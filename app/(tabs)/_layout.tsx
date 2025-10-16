import { Tabs, useRouter } from 'expo-router';
import { Hop as Home, UserPlus, LogIn, ScrollText, Database, Shield } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

export default function TabLayout() {
  const { user, userRole, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/(auth)/login');
    }
  }, [user, loading]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF7A5C" />
      </View>
    );
  }

  if (!user) {
    return null;
  }

  const isSuperAdmin = userRole?.name === 'super_admin';
  const isTenantAdmin = userRole?.name === 'tenant_admin';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#FF7A5C',
        tabBarInactiveTintColor: '#A3A3A3',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E5E5E5',
          borderTopWidth: 1.5,
          height: 65,
          paddingBottom: 10,
          paddingTop: 10,
          shadowColor: '#171717',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          elevation: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: 'Montserrat-SemiBold',
          letterSpacing: 0.3,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ size, color }) => <Home size={size} color={color} />,
          href: isTenantAdmin ? null : undefined,
        }}
      />
      <Tabs.Screen
        name="pre-register"
        options={{
          title: 'Pre-Register',
          tabBarIcon: ({ size, color }) => <UserPlus size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="check-in"
        options={{
          title: 'Check-In',
          tabBarIcon: ({ size, color }) => <LogIn size={size} color={color} />,
          href: isTenantAdmin ? null : undefined,
        }}
      />
      <Tabs.Screen
        name="logs"
        options={{
          title: 'Logs',
          tabBarIcon: ({ size, color }) => <ScrollText size={size} color={color} />,
          href: isTenantAdmin ? null : undefined,
        }}
      />
      <Tabs.Screen
        name="master-data"
        options={{
          title: 'Master Data',
          tabBarIcon: ({ size, color }) => <Database size={size} color={color} />,
          href: isSuperAdmin ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: 'Admin',
          tabBarIcon: ({ size, color }) => <Shield size={size} color={color} />,
          href: isSuperAdmin ? undefined : null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
});
