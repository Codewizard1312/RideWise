import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#4C1D95' },
        headerTintColor: '#FFFFFF',
        tabBarActiveTintColor: '#4C1D95',
        tabBarInactiveTintColor: '#64748B',
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Compare' }} />
      <Tabs.Screen name="history" options={{ title: 'History' }} />
      <Tabs.Screen name="saved" options={{ title: 'Saved' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
