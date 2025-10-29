
import express from 'express';
import { connectDB, UserModel, AuthService, ContentModel, LinkModel } from './db.js';
import { authenticationToken, validateSignupInput, type AuthRequest } from './middleware.js';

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

//create content

 app.post("/api/v1/content",authenticationToken,async(req:AuthRequest,res)=>{

  try{
    const {title,Link,tags}= req.body;
    const userId = req.user!.userId;

    if(!title || !Link){
      return res.status(411).json({
        message: 'title and link required'
      });
    }

    const newContent = new ContentModel({
      title,Link,tags:tags || [],userId
    });

    await newContent.save();

    const populatecontent = await ContentModel.findById(newContent._id).populate('tags','name');

    res.status(500).json({
      message:'content created successfully',
      data: {content: populatecontent}
  
    });

  }catch(e){
    console.error('error while creating content:',Error);
    res.status(500).json({
      message:'internal server error'
    });

  }

 });

// get content of logged in user
 app.get("/api/v1/content",authenticationToken,async(req:AuthRequest,res)=>{
  try{
    const userId = req.user!.userId;

    const userContent = await ContentModel.find({userId})
    .populate('tags','name')
    .sort({createdAt: -1});

     res.json({
      message: 'Content retrieved successfully',
      data: { content: userContent }
    });

  }catch(e){
    console.error('Get content error:', Error);
    res.status(500).json({
      message: 'Internal server error'
    });

  }

});

//create share link

 app.post("/api/v1/brain/share",authenticationToken,async(req:AuthRequest,res)=>{
  try{
    const userId = req.user!.userId;
    const { title, description } = req.body;

     const hash = req.params.shareLink;

     const shareLink = await LinkModel.findOneAndUpdate(
      { userId },
      { 
        hash,
        title: title || "My Shared Brain",
        description: description || ""
      },
      { upsert: true, new: true }
    );

    res.status(201).json({
      message: 'Share link created successfully',
      data: { 
        shareLink: `${req.protocol}://${req.get('host')}/api/v1/brain/${hash}`,
        hash 
      }
    });

  }catch(e){
    console.error('Create share link error:', Error);
    res.status(500).json({
      message: 'Internal server error'
    });

  }

 });

 //access shared content using hash

 app.get("/api/v1/brain/:shareLink",authenticationToken,async(req:AuthRequest,res)=>{
  try{
    const { shareLink } = req.params;

     const link = await LinkModel.findOne({ hash: shareLink }).populate('userId', 'username');
    if (!link) {
      return res.status(404).json({
        message: 'Shared brain not found'
      });
    }

     const sharedContent = await ContentModel.find({ userId: link.userId })
      .populate('tags', 'name')
      .sort({ createdAt: -1 });

    res.json({
      message: 'Shared brain retrieved successfully',
      data: {
        title: link.title,
        description: link.description,
        sharedBy: link.userId,
        content: sharedContent
      }
    });

  }catch(e){
     console.error('Get shared brain error:', Error);
    res.status(500).json({
      message: 'Internal server error'
    });

  }

 });

app.delete("/api/v1/content/:id", authenticationToken, async (req: AuthRequest, res) => {
  try {
    const contentId = req.params.id;
    const userId = req.user!.userId;

    
    const deletedContent = await ContentModel.findOneAndDelete({ 
      _id: contentId, 
      userId: userId 
    });

    if (!deletedContent) {
      return res.status(404).json({
        message: 'Content not found or you do not have permission to delete it'
      });
    }

    res.json({
      message: 'Content deleted successfully',
      data: { deletedContent }
    });

  } catch (error) {
    console.error('Delete content error:', error);
    res.status(500).json({
      message: 'Internal server error'
    });
  }
});


// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(` Server running on port ${PORT}`);
  console.log(`signup:post hhtp://localhost: ${PORT} /api/v1/signup`);
  console.log(`signup:post hhtp://localhost: ${PORT} /api/v1/signin`);
  console.log(`signup:post/get hhtp://localhost: ${PORT} /api/v1/content`);
  console.log(`signup:post/get hhtp://localhost: ${PORT} /api/v1/share`);
  console.log(`signup:delete hhtp://localhost: ${PORT} /api/v1/content/:id`);
});
