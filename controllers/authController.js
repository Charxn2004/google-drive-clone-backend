import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { supabase } from '../supabaseClient.js';
import { registerSchema, loginSchema } from '../validators/authSchemas.js';

const signToken = (user) =>
  jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });

export const register = async (req, res) => {
  try {
    const data = registerSchema.parse(req.body);

    // check if email exists
    const { data: existingUser, error: checkError } = await supabase
      .from('users')
      .select('id')
      .eq('email', data.email)
      .single();
    
    if (existingUser) return res.status(409).json({ error: 'Email already registered' });

    const hashed = await bcrypt.hash(data.password, 10);
    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert({
        email: data.email,
        name: data.name,
        password: hashed,
        provider: 'local',
        avatar_url: 'https://example.com/default-avatar.png'
      })
      .select('id, email, name, provider, avatar_url')
      .single();

    if (insertError) {
      console.error('Registration error:', insertError);
      return res.status(500).json({ error: 'Failed to register user' });
    }

    const token = signToken(newUser);
    res.status(201).json({ token, user: newUser });
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors });
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

export const login = async (req, res) => {
  try {
    const data = loginSchema.parse(req.body);

    const { data: user, error: selectError } = await supabase
      .from('users')
      .select('*')
      .eq('email', data.email)
      .single();
    
    if (selectError || !user || !user.password) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const match = await bcrypt.compare(data.password, user.password);
    if (!match) return res.status(400).json({ error: 'Invalid credentials' });

    const token = signToken(user);
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors });
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

export const me = async (req, res) => {
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, name, avatar_url, provider')
      .eq('id', req.user.id)
      .single();
    
    if (error || !user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ user });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

export const logout = (req, res) => {
  // In stateless JWT auth, logout is just a client-side token removal
  res.json({ message: 'Logged out successfully' });
};
