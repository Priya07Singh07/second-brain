import type { Request, Response, NextFunction } from 'express';
import {z} from 'zod';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

//zod validation

export const signupSchema = z.object({
    username: z.string()
    .min(3,{message:"username must be atleast 3 character long"})
    .max(10,{message:"username cannot exceed 10 characters"})
    .regex(/^[A-Za-z]+$/,{message:"username must contain only letters"}),

    password: z.string().
    min(8,{message:"password must be at least 8 character"})
    .max(20,{message:"password should not exceed 20 characters"})
});

//zod for signin

export const signinSchema=z.object({
  username: z.string().min(1,{message:"username is required"}),
  password: z.string().min(1,{message:"password is required"})
});

//signup middleware

export const validateSignupInput = (req:Request,res: Response, next: NextFunction)=>{
    try{
        const result=signupSchema.safeParse(req.body);

        if(!result.success){
            const firstError = result.error.issues;
            return res.status(411).json({
                message:firstError,
            });
        }

        next();
    }catch(error){
        console.error('validate error:',error);
        return res.status(500).json({
  message: 'Internal server error'
        });
    }
};

export const validateSigninInput = (req:Request,res:Response,next:NextFunction)=>{
    try{
        const result= signinSchema.safeParse(req.body);

        if(!result.success){
            const firstError= result.error.issues;
            return res.status(411).json({
                message:firstError,
            });
        }
        next();

    }catch(e){
        console.error('validation middleware error:',Error);
        return res.status(500).json({
            message:'internal server during validation'
        });

    }
};

//authrequest for token
export interface AuthRequest extends Request {
  user?: { userId: string; username: string };
}

export const authenticationToken= (req:AuthRequest,res:Response,next:NextFunction)=>{
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if(!token){
        return res.status(40).json({
            message:'access token required'
        });
    }

    try{
        const decoded = jwt.verify(token, JWT_SECRET as string) as unknown as{userId: string,username:string};
        req.user= decoded;
        next();


    }catch(e){
        return res.status(403).json({
            message:'invalid or expired token'
        });

    }
;
}