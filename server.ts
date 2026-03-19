import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import prisma from './src/lib/prisma.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'fallback-secret-key-change-me');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());
  app.use(cookieParser());

  // Auth Middleware
  const authenticate = async (req: any, res: any, next: any) => {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      req.user = payload;
      next();
    } catch (err) {
      res.status(401).json({ error: 'Invalid token' });
    }
  };

  // --- Auth Routes ---

  app.post('/api/auth/register', async (req, res) => {
    const { name, email, password } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({
        data: { name, email, password: hashedPassword },
      });
      res.status(201).json({ message: 'User created' });
    } catch (err: any) {
      if (err.code === 'P2002') return res.status(400).json({ error: 'Email already exists' });
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = await new SignJWT({ id: user.id, email: user.email })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('24h')
      .sign(JWT_SECRET);

    res.cookie('token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.json({ user: { id: user.id, name: user.name, email: user.email, birthday: user.birthday } });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie('token');
    res.json({ message: 'Logged out' });
  });

  app.get('/api/auth/me', authenticate, async (req: any, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, name: true, email: true, birthday: true }
    });
    res.json({ user });
  });

  app.put('/api/auth/profile', authenticate, async (req: any, res) => {
    const { name, birthday } = req.body;
    try {
      const user = await prisma.user.update({
        where: { id: req.user.id },
        data: { 
          name, 
          birthday: birthday ? new Date(birthday) : null 
        },
        select: { id: true, name: true, email: true, birthday: true }
      });
      res.json({ user });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update profile' });
    }
  });

  app.put('/api/auth/change-password', authenticate, async (req: any, res) => {
    const { currentPassword, newPassword } = req.body;
    try {
      const user = await prisma.user.findUnique({ where: { id: req.user.id } });
      if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
        return res.status(401).json({ error: 'Invalid current password' });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await prisma.user.update({
        where: { id: req.user.id },
        data: { password: hashedPassword }
      });
      res.json({ message: 'Password updated successfully' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to change password' });
    }
  });

  app.post('/api/auth/reset-password-check', async (req, res) => {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      res.json({ exists: true });
    } else {
      res.status(404).json({ error: 'Account does not exist' });
    }
  });

  app.post('/api/auth/reset-password', async (req, res) => {
    const { email, newPassword } = req.body;
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    try {
      await prisma.user.update({
        where: { email },
        data: { password: hashedPassword },
      });
      res.json({ message: 'Password reset successful' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to reset password' });
    }
  });

  // --- Todo Routes ---

  app.get('/api/todos', authenticate, async (req: any, res) => {
    const { date } = req.query;
    const userId = req.user.id;
    
    const where: any = { userId };
    if (date) {
      const [year, month, day] = (date as string).split('-').map(Number);
      const startOfDay = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
      const endOfDay = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
      where.date = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    const todos = await prisma.todo.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    res.json(todos);
  });

  app.post('/api/todos', authenticate, async (req: any, res) => {
    const { content, date } = req.body;
    const userId = req.user.id;
    try {
      const todo = await prisma.todo.create({
        data: {
          content,
          date: new Date(date),
          userId,
        },
      });
      res.status(201).json(todo);
    } catch (err) {
      res.status(500).json({ error: 'Failed to create todo' });
    }
  });

  app.put('/api/todos/:id', authenticate, async (req: any, res) => {
    const { id } = req.params;
    const { content, date, status } = req.body;
    const userId = req.user.id;

    try {
      const todo = await prisma.todo.update({
        where: { id, userId },
        data: { content, date: date ? new Date(date) : undefined, status },
      });
      res.json(todo);
    } catch (err) {
      res.status(500).json({ error: 'Failed to update todo' });
    }
  });

  app.delete('/api/todos/:id', authenticate, async (req: any, res) => {
    const { id } = req.params;
    const userId = req.user.id;

    try {
      await prisma.todo.delete({ where: { id, userId } });
      res.json({ message: 'Todo deleted' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete todo' });
    }
  });

  // --- Vite / Static Assets ---

  if (process.env.NODE_ENV !== 'production') {
    createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    }).then((vite) => {
      app.use(vite.middlewares);
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on http://localhost:${PORT}`);
      });
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });

    if (!process.env.VERCEL) {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on http://localhost:${PORT}`);
      });
    }
  }

export default app;
