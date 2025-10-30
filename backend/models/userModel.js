const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const axios = require('axios');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    pic: {
        type: String,
        required: true,
        default: "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg",
    },
    isAdmin: {
        type: Boolean,
        required: true,
        default: false,
    },
    gender: {
        type: String,
    }
});

userSchema.pre('save', async function (next) {
    try {
        // Only hash password if it's modified
        if (this.isModified('password')) {
            this.password = await bcrypt.hash(this.password, 12);
        }
        
        this.passwordConfirm = undefined;

        // Try to get gender from API with timeout
        try {
            const value = await axios.get(`https://api.genderize.io?name=${this.name.split(' ')[0]}`, {
                timeout: 3000 // 3 second timeout
            });
            this.gender = value.data.gender;
        } catch (error) {
            console.log('⚠️ Gender API failed, using default:', error.message);
            this.gender = 'unknown'; // Default value if API fails
        }

        const menImgList = [
            'https://i.ibb.co/d2qRfFh/9434619.jpg',
            'https://i.ibb.co/GF5K0Zx/9439678.jpg',
            'https://i.ibb.co/LQvJbv1/27470334-7309681.jpg'
        ];
        const womenImgList = [
            'https://i.ibb.co/4fSJHhf/27470349-7309670.jpg',
            'https://i.ibb.co/KrCfzc3/27470336-7294793.jpg',
            'https://i.ibb.co/WHQPSRX/7309700.jpg'
        ];

        let randomNumber = Math.floor((Math.random() * 3));
        
        if (this.pic === 'https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg') {
            if (this.gender === 'male') {
                this.pic = menImgList[randomNumber];
            } else if (this.gender === 'female') {
                this.pic = womenImgList[randomNumber];
            } else {
                // If gender is unknown, randomly choose
                this.pic = Math.random() > 0.5 ? menImgList[randomNumber] : womenImgList[randomNumber];
            }
        }

        next();
    } catch (error) {
        console.error('❌ Error in pre-save hook:', error);
        next(error);
    }
});

userSchema.methods.correctPassword = async function (passwordDB, typedPassword) {
    return await bcrypt.compare(typedPassword, passwordDB);
}

const User = mongoose.model('User', userSchema);
module.exports = User;