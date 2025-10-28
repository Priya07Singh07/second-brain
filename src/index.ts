
// app.post("/api/v1/content",(req,res)=>{

// });
// app.get("/api/v1/content",(req,res)=>{

// });
// app.delete("/api/v1/content",(req,res)=>{

// });
// app.post("/api/v1/brain/share",(req,res)=>{

// });
// app.get("/api/v1/brain/:shareLink",(req,res)=>{

// });
import express from 'express';
import { connectDB, UserModel, AuthService } from './db.js';
import { validateSignupInput } from './middleware.js';

const app = express();

// Middleware
app.use(express.json());

// Database connection
connectDB();

//signup
app.post('/api/v1/signup', validateSignupInput, async (req, res) => {
  try {
    const { username, password } = req.body;

    // Check if user already exists
    const existingUser = await UserModel.findOne({ username });
    if (existingUser) {
      return res.status(403).json({
        message: 'User already exists with this username'
      });
    }

    // Create new user
    const newUser = new UserModel({
      username,
      password
    });

    await newUser.save();

    res.status(200).json({
      message: 'Signed up successfully'
    });

  } catch (error: any) {
    console.error('Signup error:', error);
    
    if (error.code === 11000) {
      return res.status(403).json({
        message: 'User already exists with this username'
      });
    }
    
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0] as any;
      return res.status(411).json({
        message: firstError.message
      });
    }
    
    res.status(500).json({
      message: 'Internal server error'
    });
  }
});

// signin
app.post('/api/v1/signin', validateSignupInput, async (req, res) => {
  try {
    const { username, password } = req.body;

    // Find user by username
    const user = await UserModel.findOne({ username });
    if (!user) {
      return res.status(403).json({
        message: 'Wrong username or password'
      });
    }

    // Compare passwords
    const isPasswordValid = await AuthService.comparePassword(password, user.password);
    if (!isPasswordValid) {
      return res.status(403).json({
        message: 'Wrong username or password'
      });
    }

    // Generate JWT token
    const token = AuthService.genetrateToken(user._id.toString(), user.username);

    res.status(200).json({
      token: token
    });

  } catch (error) {
    console.error('Signin error:', error);
    res.status(500).json({
      message: 'Internal server error'
    });
  }
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(` Server running on port ${PORT}`);
});
