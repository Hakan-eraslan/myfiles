import React from 'react';
import { Text, Image } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../Screens/HomeScreen';
import DocumentScreen from '../Screens/DocumentScreen';
import ScanScreen from '../Screens/ScanScreen';
import SigininDocumentsScreen from '../Companents/DocumentsScreen/SigininDocumentsScreen';
import ScanDocument from '../Companents/DocumentsScreen/ScanDocument';
import UploadScreen from '../Companents/DocumentsScreen/UploadScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Document Stack Navigator
const DocumentStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="DocumentScreen" component={DocumentScreen} />
      <Stack.Screen name="SigininDocumentsScreen" component={SigininDocumentsScreen} />
      <Stack.Screen name="ScanDocument" component={ScanDocument} />
      <Stack.Screen name="UploadScreen" component={UploadScreen} />
    </Stack.Navigator>
  );
};

// Home Stack Navigator (ScanScreen'i dahil et)
const HomeStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="HomeScreen" component={HomeScreen} />
      <Stack.Screen name="ScanScreen" component={ScanScreen} />
    </Stack.Navigator>
  );
};

// Icon Components
const HomeIcon = ({ focused }) => (
  <Text style={{ fontSize: 24, color: focused ? '#667eea' : '#999' }}>🏠</Text>
);

const ScanIcon = ({ focused }) => (
  <Text style={{ fontSize: 24, color: focused ? '#667eea' : '#999' }}>📱</Text>
);

const DocumentIcon = ({ focused }) => (
  <Text style={{ fontSize: 24, color: focused ? '#667eea' : '#999' }}>📁</Text>
);

const AppNavigation = () => {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: '#fff',
            borderTopWidth: 0,
            elevation: 10,
            shadowColor: '#000',
            shadowOffset: {
              width: 0,
              height: -2,
            },
            shadowOpacity: 0.1,
            shadowRadius: 3.84,
            height: 90,
            paddingBottom: 20,
            paddingTop: 10,
          },
          tabBarActiveTintColor: '#667eea',
          tabBarInactiveTintColor: '#999',
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
          },
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeStack}
          options={{
            tabBarLabel: 'Ana Sayfa',
            tabBarIcon: ({ focused }) => (
              <HomeIcon focused={focused} />
            ),
          }}
        />
        <Tab.Screen
          name="ScanTab"
          component={ScanScreen}
          options={{
            tabBarLabel: 'Belge Tara',
            tabBarIcon: ({ focused }) => (
              <ScanIcon focused={focused} />
            ),
          }}
        />
        <Tab.Screen
          name="DocumentStack"
          component={DocumentStack}
          options={{
            tabBarLabel: 'Belgelerim',
            tabBarIcon: ({ focused }) => (
              <DocumentIcon focused={focused} />
            ),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigation;
