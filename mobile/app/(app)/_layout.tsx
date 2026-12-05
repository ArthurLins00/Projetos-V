import { View } from 'react-native';
import { Stack } from 'expo-router/stack';
import { useTheme } from '../../src/theme';
import { TermsGate } from '../../src/components/TermsGate';
import { usePushNotifications } from '../../src/hooks/usePushNotifications';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { useAuth } from '../../src/contexts/AuthContext';
import { isStaff } from '../../src/models/User';

export default function AppLayout() {
  const { colors } = useTheme();
  const { user } = useAuth();
  usePushNotifications();

  // O backend já recusa com 403, mas sem o guard o perfil errado chegaria a abrir a tela; sem permissão, volta para o index
  const isCitizen = user?.perfil === 'Cidadao';
  const staff = isStaff(user?.perfil);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerShadowVisible: false,
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700', fontSize: 18, color: colors.text },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="demand/[id]/index" options={{ title: 'Detalhes da Demanda' }} />
        <Stack.Screen name="assistant" options={{ title: 'Assistente Fiscalize' }} />
        <Stack.Screen name="profile" options={{ title: 'Meu Perfil' }} />
        <Stack.Screen name="help" options={{ title: 'Ajuda' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notificações' }} />
        <Stack.Protected guard={isCitizen}>
          <Stack.Screen name="create-demand" options={{ title: 'Nova Demanda' }} />
          <Stack.Screen name="demand/[id]/edit" options={{ title: 'Editar Demanda' }} />
        </Stack.Protected>
        <Stack.Protected guard={staff}>
          <Stack.Screen name="manage/[id]" options={{ title: 'Gerenciar Chamado' }} />
          <Stack.Screen name="environment" options={{ title: 'Painel Ambiental' }} />
          <Stack.Screen name="admin/users" options={{ title: 'Usuários' }} />
        </Stack.Protected>
      </Stack>
      <OfflineBanner />
      <TermsGate />
    </View>
  );
}
