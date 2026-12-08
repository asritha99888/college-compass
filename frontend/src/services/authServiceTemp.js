


import { supabase } from '../lib/supabase';

export async function registerStudent(email, password, fullName) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });

  if (error) throw error;

  console.log('Supabase signup response:', {
    userCreated: !!data.user,
    emailConfirmed: !!data.user?.email_confirmed_at,
    sessionCreated: !!data.session,
    userMetadata: data.user?.user_metadata,
  });

  return data;
}
export async function loginStudent(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;

  return data;
}

export async function verifyEmailOTP(email, otp) {
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token: otp,
    type: 'signup',
  });

  if (error) throw error;

  return data;
}
