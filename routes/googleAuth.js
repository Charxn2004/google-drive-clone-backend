import { Router } from 'express';
import passport from 'passport';
import jwt from 'jsonwebtoken';
import { supabase } from '../supabaseClient.js';
import '../utils/passport.js'; // initializes Google strategy

const router = Router();

// 1) Kick off Google login
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

// 2) Callback
router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/api/auth/failure' }),
  async (req, res) => {
    try {
      const profile = req.user; // set by passport strategy
      const { email, name, picture, provider, provider_id } = profile;

      // Try existing by provider/provider_id
      const { data: existingByProvider } = await supabase
        .from('users')
        .select('id, email, name')
        .eq('provider', provider)
        .eq('provider_id', provider_id)
        .maybeSingle();

      let user = existingByProvider;

      if (!user) {
        // Merge by email if user already exists locally
        const { data: byEmail } = await supabase
          .from('users')
          .select('id, email, name')
          .eq('email', email)
          .maybeSingle();

        if (byEmail) {
          // Update existing user with provider details
          await supabase
            .from('users')
            .update({ provider, provider_id, avatar_url: picture })
            .eq('id', byEmail.id);
          user = byEmail;
        } else {
          // Insert new user
          const { data: inserted, error: insertErr } = await supabase
            .from('users')
            .insert({
              email,
              name,
              password: null,
              provider,
              provider_id,
              avatar_url: picture,
            })
            .select('id, email, name')
            .single();
          if (insertErr) throw insertErr;
          user = inserted;
        }
      }

      const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });

      // Redirect to frontend with token
      const redirectURL = new URL('/oauth/callback', process.env.CORS_ORIGIN);
      redirectURL.searchParams.set('token', token);
      return res.redirect(redirectURL.toString());
    } catch (e) {
      console.error(e);
      res.redirect('/api/auth/failure');
    }
  }
);

// Optional failure route
router.get('/failure', (_req, res) => res.status(401).send('Google auth failed'));

export default router;
