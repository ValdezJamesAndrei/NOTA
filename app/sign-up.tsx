import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity, ScrollView } from 'react-native';
import { Link, router } from 'expo-router';
import { NeomorphicInput, NeomorphicButton } from '../components/Neomorphic';
import { FontAwesome } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import Colors from '../constants/Colors';

export default function SignUpScreen() {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSignUp = async () => {
    setErrorMessage('');
    
    if (!email || !username || !password || !confirmPassword) {
      setErrorMessage('Please fill in all fields.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          username,
        }
      }
    });

    if (error) {
      setErrorMessage(error.message);
    } else {
      // Supabase auto-logs you in if email confirmation is off. 
      // We sign out immediately so we can force you to the sign-in page.
      await supabase.auth.signOut();
      
      router.replace({
        pathname: '/sign-in',
        params: { message: 'Account successfully created' }
      });
    }
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>NOTA</Text>
        
        <View style={styles.formContainer}>
          
          {errorMessage ? (
            <Text style={styles.errorText}>{errorMessage}</Text>
          ) : null}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <NeomorphicInput 
              placeholder="Email" 
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!loading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Username</Text>
            <NeomorphicInput 
              placeholder="Username" 
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              editable={!loading}
            />
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordContainer}>
              <NeomorphicInput 
                style={styles.passwordInput}
                placeholder="Password" 
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                editable={!loading}
              />
              <TouchableOpacity 
                style={styles.eyeIcon} 
                onPress={() => setShowPassword(!showPassword)}
                disabled={loading}
              >
                <FontAwesome name={showPassword ? "eye" : "eye-slash"} size={20} color="#000" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirm Password</Text>
            <View style={styles.passwordContainer}>
              <NeomorphicInput 
                style={styles.passwordInput}
                placeholder="Confirm Password" 
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                editable={!loading}
              />
              <TouchableOpacity 
                style={styles.eyeIcon} 
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={loading}
              >
                <FontAwesome name={showConfirmPassword ? "eye" : "eye-slash"} size={20} color="#000" />
              </TouchableOpacity>
            </View>
          </View>

          <NeomorphicButton 
            title={loading ? "Creating..." : "Sign up"} 
            style={styles.signUpButton} 
            onPress={handleSignUp} 
            disabled={loading}
          />

          <View style={styles.footerContainer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/sign-in" asChild>
              <TouchableOpacity disabled={loading}>
                <Text style={styles.signInText}>Sign in</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF0F0',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 35,
    paddingTop: 80,
    paddingBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
    marginBottom: 30,
    letterSpacing: 2,
  },
  errorText: {
    color: 'red',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 15,
    fontWeight: 'bold',
  },
  formContainer: {
    width: '100%',
    maxWidth: 450,
  },
  inputGroup: {
    marginBottom: 15,
  },
  label: {
    fontSize: 10,
    color: '#A09090',
    marginBottom: 6,
    marginLeft: 15,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    paddingRight: 50,
  },
  eyeIcon: {
    position: 'absolute',
    right: 20,
  },
  signUpButton: {
    marginTop: 15,
    marginBottom: 20,
    paddingVertical: 18,
  },
  footerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    color: '#333',
    fontSize: 12,
  },
  signInText: {
    color: '#FF9B9B',
    fontSize: 12,
  },
});
