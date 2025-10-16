import { View, Text, StyleSheet } from 'react-native';

interface LogoProps {
  size?: number;
}

export default function Logo({ size = 60 }: LogoProps) {
  return (
    <View style={[styles.logo, { width: size, height: size }]}>
      <Text style={[styles.logoText, { fontSize: size * 0.5 }]}>K</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: {
    alignSelf: 'center',
    borderRadius: 1000,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: 'Playfair-Bold',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
});
