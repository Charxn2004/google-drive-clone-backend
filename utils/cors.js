import cors from 'cors';

const corsMiddleware = cors({
  origin: (origin, callback) => {
    const allowedOrigins = [
      'https://gdc-f.vercel.app',
      'http://localhost:5173',  // for local development
    ];
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.log('Blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});

export default corsMiddleware;
