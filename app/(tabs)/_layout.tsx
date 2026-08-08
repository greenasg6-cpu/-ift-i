import { Tabs } from 'expo-router';
import { ColorValue, Text } from 'react-native';
import { AuthGate } from '../../components/AuthGate';
import { useAuth } from '../../lib/authContext';

function Icon({ symbol, color }: { symbol: string; color: ColorValue }) {
  return <Text style={{ fontSize: 18, color }}>{symbol}</Text>;
}

function TabsInner() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#2e7d32' },
        headerTintColor: '#fff',
        tabBarActiveTintColor: '#2e7d32',
        tabBarLabelStyle: { fontSize: 10 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Tarlalarım',
          tabBarIcon: ({ color }) => <Icon symbol="🌾" color={color} />,
        }}
      />
      <Tabs.Screen
        name="takvim"
        options={{
          title: 'Takvim',
          tabBarIcon: ({ color }) => <Icon symbol="📅" color={color} />,
        }}
      />
      <Tabs.Screen
        name="hava"
        options={{
          title: 'Hava',
          tabBarIcon: ({ color }) => <Icon symbol="⛅" color={color} />,
        }}
      />
      <Tabs.Screen
        name="pazar"
        options={{
          title: 'Pazar Yeri',
          tabBarIcon: ({ color }) => <Icon symbol="🛒" color={color} />,
        }}
      />
      <Tabs.Screen
        name="fiyatlar"
        options={{
          title: 'Fiyatlarım',
          tabBarIcon: ({ color }) => <Icon symbol="💰" color={color} />,
        }}
      />
      <Tabs.Screen
        name="profil"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color }) => <Icon symbol="👤" color={color} />,
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: 'Admin',
          href: isAdmin ? undefined : null,
          tabBarIcon: ({ color }) => <Icon symbol="🛡️" color={color} />,
        }}
      />
    </Tabs>
  );
}

export default function TabsLayout() {
  return (
    <AuthGate>
      <TabsInner />
    </AuthGate>
  );
}
