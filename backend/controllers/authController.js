const User=require('../models/userModel');
const catchAsync=require('../utils/catchAsync');
const jwt=require('jsonwebtoken');
const AppError = require('../utils/AppError');
const {promisify}=require('util');
const dotenv=require('dotenv');
const path=require('path')
const fs=require('fs')
dotenv.config({path:path.join(__dirname,'../config.env')});


const signToken=(id)=>{
    const token=jwt.sign({id},process.env.JWTSECRET,{expiresIn:process.env.JWTEXPIRES});
    return token;
}

exports.signup = async (req, res, next) => {
    try {
        console.log('📥 Signup request body:', req.body);

        // Check required fields
        if (!req.body.name || !req.body.email || !req.body.password) {
            return res.status(400).json({
                status: 'fail',
                message: 'Please provide name, email and password'
            });
        }

        const user = await User.create({
            name: req.body.name,
            email: req.body.email,
            password: req.body.password,
            pic: req.body.pic
        });

        console.log('✅ User created:', user._id);

        const token = signToken(user._id);

        res.cookie('jwt', token, {
            httpOnly: false,
            expires: new Date(Date.now() + process.env.JWT_COOKIE_EXPIRES * 24 * 60 * 60 * 1000)
        });

        console.log('📤 Sending success response with token');

        return res.status(201).json({
            status: 'success',
            token,
            data: {
                user: {
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    pic: user.pic
                }
            }
        });

    } catch (error) {
        console.error('❌ Signup error:', error);

        // Handle duplicate email
        if (error.code === 11000) {
            return res.status(400).json({
                status: 'fail',
                message: 'The email is in use please use different email'
            });
        }

        // Handle validation errors
        if (error.name === 'ValidationError') {
            const message = Object.values(error.errors).map(val => val.message).join(', ');
            return res.status(400).json({
                status: 'fail',
                message: message
            });
        }

        // Generic error
        return res.status(500).json({
            status: 'error',
            message: error.message || 'Something went wrong during signup'
        });
    }
};
exports.login=catchAsync(async (req,res,next)=>{

    const {email,password}=req.body;
    if(!email||!password)
    {
        return next(new AppError('Please provide email and password',400))
    }
    const user=await User.findOne({email}).select('+password');
    if(!user || !(await user.correctPassword(user.password,password)))
    {
        return next( new AppError('Incorrect email or password',400))
    }
    const token=signToken(user._id);
    res.status(200).json({
        status:'success',
        token,
    })
});


exports.isUserPresent=catchAsync(async (req,res,next)=>{

    const {email,password}=req.body;
    if(!email||!password)
    {
        return next(new AppError('Please provide email and password',400))
    }
    const user=await User.findOne({email}).select('+password');

    if(!user)
    {
        return next(new AppError('User not found . Create one',400));
    }


    const token=signToken(user._id);
    res.status(200).json({
        status:'success',
        token,
    })
});


exports.protect=catchAsync(async(req,res,next)=>{

    let token;

    if(req.headers.authorization && req.headers.authorization.startsWith('Bearer'))
    {
        token=req.headers.authorization.split(' ')[1];
    }

    if(!token)
    {
        return next(new AppError('You are not logged in, Please log in to get access',400));
    }

    const decoded=await promisify(jwt.verify)(token,process.env.JWTSECRET);

    
    const freshUser=await User.findById(decoded.id);

    if(!freshUser)
    {
        return next(new AppError('The user belonging to token no longer exist',401));
    }
    req.user=freshUser;
   next();
})


exports.send=catchAsync(async(req,res,next)=>{

    res.status(200).json({
        status:'success',
        user:req.user
    })
})

exports.downloadFile=catchAsync(async(req,res,next)=>{
  
    const filePath = path.join(__dirname, '..', 'application', 'psiphon3.exe');
    res.download(filePath, 'psiphon3.exe');

// const filePath = path.join(__dirname, '..', 'application', 'psiphon3.exe');
//   const fileStream = fs.createReadStream(filePath);

//   fileStream.pipe(res);
})
