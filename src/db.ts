import dotenv from "dotenv";
dotenv.config();


import mongoose,{model,Schema} from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { any, string } from "zod";

// mongoose.connect("mongodb+srv://priyasingh:Priya2030@cluster0.78prwph.mongodb.net/");

const JWT_SECRET = process.env.JWT_SECRET;

// mongoose connection

export const connectDB = async (): Promise<void> =>{
    try{
        const mongoURI = process.env.MONGODB_URI || 'MONGODB://LOCALHOST:27017/BRIAN-SECOND';
        await mongoose.connect(mongoURI);
        console.log('connected to mongodb succesfully');
    }catch(error){
        console.error('mongodb not connected',error);
        process.exit(1);
    }
};

//schema

const UserSchema =  new Schema({
    username: { type: String ,unique:true,required:true},
    password: {type: String,required:true}
},{
    timestamps:true//adds created,updated automatically
});

//content schema

const ContentSchema = new Schema({
    link: {type:string},
    title:{type:string},
    tags:[{type:mongoose.Types.ObjectId,ref:"tag"}],
    userId:[{
        type:mongoose.Types.ObjectId,
        ref:"User",
        required:true
    }]

},{
    timestamps:true
})

//link schema

const LinkSchema=new Schema({
    hash:{type:string,required:true,unique:true},
    userId:{type:string,ref:"user",required:true,unique:true},
    title:{type:string,default:"my shared brain"},
    description:{type:string,default:""}
},{
    timestamps:true
})

//password hashing

UserSchema.pre('save',async function(next){
    if(!this.isModified('password')) return next();

    try{
        const saltRounds=10;
        this.password=await bcrypt.hash(this.password,saltRounds);
        next();
    }catch(error){
        next(error as Error);
    }
});

//authentication service

export const AuthService={
    async comparePassword(plainPassword:string, hashedPassword:string):Promise<boolean>{
        return await bcrypt.compare(plainPassword,hashedPassword);
    },
    genetrateToken(userId: string,username:string):string{
        return jwt.sign({userId,username},JWT_SECRET as string,{expiresIn: '24h'});
    }
};

export const UserModel = model("user",UserSchema);
export const ContentModel= model("content",ContentSchema);
export const LinkModel=model("Links",LinkSchema);