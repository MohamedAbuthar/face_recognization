import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import React from 'react';
import {
    ActivityIndicator,
    Modal,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export interface UserInfo {
  name: string;
  employeeId: string;
  phone: string;
  userId: string;
}

interface UserRecognitionDialogProps {
  visible: boolean;
  user: UserInfo | null;
  timestamp: string;
  onCheckIn: () => void;
  onCheckOut: () => void;
  onClose: () => void;
  isLoading?: boolean;
  canCheckIn: boolean;
  canCheckOut: boolean;
}

export const UserRecognitionDialog: React.FC<UserRecognitionDialogProps> = ({
  visible,
  user,
  timestamp,
  onCheckIn,
  onCheckOut,
  onClose,
  isLoading = false,
  canCheckIn,
  canCheckOut,
}) => {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  if (!user) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <ThemedView style={styles.dialog}>
          <ThemedText type="title" style={styles.title}>
            Face Recognized
          </ThemedText>

          <View style={styles.userInfo}>
            <View style={styles.infoRow}>
              <ThemedText type="defaultSemiBold">Name:</ThemedText>
              <ThemedText style={styles.infoValue}>{user.name}</ThemedText>
            </View>

            <View style={styles.infoRow}>
              <ThemedText type="defaultSemiBold">Employee ID:</ThemedText>
              <ThemedText style={styles.infoValue}>{user.employeeId}</ThemedText>
            </View>

            <View style={styles.infoRow}>
              <ThemedText type="defaultSemiBold">Phone:</ThemedText>
              <ThemedText style={styles.infoValue}>{user.phone}</ThemedText>
            </View>

            <View style={styles.infoRow}>
              <ThemedText type="defaultSemiBold">Time:</ThemedText>
              <ThemedText style={styles.infoValue}>{timestamp}</ThemedText>
            </View>
          </View>

          {isLoading ? (
            <ActivityIndicator size="large" color={colors.tint} style={styles.loader} />
          ) : (
            <View style={styles.buttonContainer}>
              {canCheckIn && (
                <TouchableOpacity
                  style={[styles.button, styles.checkInButton]}
                  onPress={onCheckIn}
                >
                  <ThemedText style={styles.buttonText}>Check-In</ThemedText>
                </TouchableOpacity>
              )}

              {canCheckOut && (
                <TouchableOpacity
                  style={[styles.button, styles.checkOutButton]}
                  onPress={onCheckOut}
                >
                  <ThemedText style={styles.buttonText}>Check-Out</ThemedText>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.button, styles.closeButton]}
                onPress={onClose}
              >
                <ThemedText style={styles.buttonText}>Close</ThemedText>
              </TouchableOpacity>
            </View>
          )}
        </ThemedView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dialog: {
    width: '85%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  title: {
    textAlign: 'center',
    marginBottom: 20,
    fontSize: 24,
  },
  userInfo: {
    marginBottom: 24,
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  infoValue: {
    flex: 1,
    textAlign: 'right',
    marginLeft: 12,
  },
  buttonContainer: {
    gap: 12,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkInButton: {
    backgroundColor: '#4CAF50',
  },
  checkOutButton: {
    backgroundColor: '#FF9800',
  },
  closeButton: {
    backgroundColor: '#757575',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loader: {
    marginVertical: 20,
  },
});

