import React from 'react'
import Main from '../components/SignupComponents/Main'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { redirect } from 'react-router-dom'
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';


export default function Signup() {
  return (
    <GoogleOAuthProvider clientId="438058612514-mr6pvrfg97crajaid4grj88l95vo8u82.apps.googleusercontent.com">
      <Main></Main>
    </GoogleOAuthProvider>
  )
}


export async function action({ request }) {
  console.log('🔍 Action called!');
  console.log('🌐 API URL:', process.env.REACT_APP_API_URL);

  const data = await request.formData();
  
  const name = data.get('name');
  const email = data.get('email');
  const password = data.get('password');
  const isGoogleSignIn = data.get('isGoogle');
  const pic = data.get('pic');

  console.log('📤 Form Data:', { name, email, password: '***', isGoogleSignIn, pic: pic ? 'yes' : 'no' });

  // Google Sign In
  if (isGoogleSignIn) {
    console.log('🔍 Google Sign In - Checking if user exists...');

    try {
      const gresponse = await fetch(`${process.env.REACT_APP_API_URL}/api/v1/users/ispresent`, {
        method: 'POST',
        headers: {
          'Content-type': 'application/json'
        },
        body: JSON.stringify({ name, email, password, pic })
      });

      console.log('📥 Google check status:', gresponse.status);
      
      if (gresponse.ok) {
        const gresponseData = await gresponse.json();
        console.log('📥 Google check data:', gresponseData);

        if (gresponseData.status === 'success' && gresponseData.token) {
          localStorage.setItem('jwt', gresponseData.token);
          console.log('✅ Google user logged in! Redirecting...');
          toast.success('Welcome back!');
          return redirect('/home/message');
        }
      } else {
        console.log('User not found, will create new account');
      }
    } catch (error) {
      console.error('❌ Google check error:', error);
    }
  }

  // Regular Signup or Google signup if user doesn't exist
  console.log('📤 Creating new account...');

  try {
    const signupData = {
      name,
      email,
      password
    };

    if (pic) {
      signupData.pic = pic;
    }

    console.log('📤 Sending to signup API:', signupData);

    const response = await fetch(`${process.env.REACT_APP_API_URL}/api/v1/users/signup`, {
      method: 'POST',
      headers: {
        'Content-type': 'application/json'
      },
      body: JSON.stringify(signupData)
    });

    console.log('📥 Signup response status:', response.status);

    const responseData = await response.json();
    console.log('📥 Signup response data:', responseData);

    if (!response.ok) {
      console.error('❌ Signup failed:', responseData);
      toast.error(responseData.message || 'Signup failed. Please try again.');
      return { error: responseData.message };
    }

    if (responseData.status === 'success' && responseData.token) {
      localStorage.setItem('jwt', responseData.token);
      console.log('✅ Signup successful! Token saved. Redirecting...');
      toast.success('Account created successfully!');
      return redirect('/home/message');
    } else {
      console.error('❌ No token in response');
      toast.error('Signup failed - please try again');
      return { error: 'No token received' };
    }

  } catch (error) {
    console.error('❌ Signup error:', error);
    toast.error('Network error. Please check if backend is running.');
    return { error: error.message };
  }
}