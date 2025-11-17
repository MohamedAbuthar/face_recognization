import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { runAllTests, type TestResult } from '@/services/firebaseTest';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

export default function TestFirebaseScreen() {
  const [isTesting, setIsTesting] = useState(false);
  const [results, setResults] = useState<{
    auth: TestResult;
    firestore: TestResult;
    storage: TestResult;
    overall: boolean;
  } | null>(null);
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const handleTest = async () => {
    setIsTesting(true);
    setResults(null);

    try {
      const testResults = await runAllTests();
      setResults(testResults);

      if (testResults.overall) {
        Alert.alert(
          '✅ All Tests Passed!',
          'Firebase connection is working correctly:\n\n' +
          `• Authentication: ${testResults.auth.success ? '✅' : '❌'}\n` +
          `• Firestore: ${testResults.firestore.success ? '✅' : '❌'}\n` +
          `• Storage: ${testResults.storage.success ? '✅' : '❌'}`,
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          '⚠️ Some Tests Failed',
          'Please check the results below and verify your Firebase configuration.',
          [{ text: 'OK' }]
        );
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to run tests');
    } finally {
      setIsTesting(false);
    }
  };

  const renderTestResult = (title: string, result: TestResult) => {
    return (
      <View style={styles.resultCard}>
        <View style={styles.resultHeader}>
          <ThemedText type="defaultSemiBold" style={styles.resultTitle}>
            {title}
          </ThemedText>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: result.success ? '#4CAF50' : '#F44336' },
            ]}
          >
            <ThemedText style={styles.statusText}>
              {result.success ? '✅ PASS' : '❌ FAIL'}
            </ThemedText>
          </View>
        </View>
        <ThemedText style={styles.resultMessage}>{result.message}</ThemedText>
        {result.details && (
          <View style={styles.detailsContainer}>
            <ThemedText type="defaultSemiBold" style={styles.detailsTitle}>
              Details:
            </ThemedText>
            <ThemedText style={styles.detailsText}>
              {typeof result.details === 'object'
                ? JSON.stringify(result.details, null, 2)
                : result.details}
            </ThemedText>
          </View>
        )}
      </View>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedView style={styles.content}>
          <ThemedText type="title" style={styles.title}>
            Firebase Connection Test
          </ThemedText>

          <ThemedText style={styles.description}>
            This test will verify that your Firebase connection is working correctly.
            It will test:
          </ThemedText>

          <View style={styles.testList}>
            <ThemedText style={styles.testItem}>• Anonymous Authentication</ThemedText>
            <ThemedText style={styles.testItem}>• Firestore Database (Read/Write)</ThemedText>
            <ThemedText style={styles.testItem}>• Firebase Storage (Upload/Download)</ThemedText>
          </View>

          <TouchableOpacity
            style={[styles.testButton, { backgroundColor: colors.tint }]}
            onPress={handleTest}
            disabled={isTesting}
          >
            {isTesting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <ThemedText style={styles.testButtonText}>Run Tests</ThemedText>
            )}
          </TouchableOpacity>

          {results && (
            <View style={styles.resultsContainer}>
              <ThemedText type="subtitle" style={styles.resultsTitle}>
                Test Results
              </ThemedText>

              <View
                style={[
                  styles.overallStatus,
                  { backgroundColor: results.overall ? '#4CAF50' : '#F44336' },
                ]}
              >
                <ThemedText style={styles.overallStatusText}>
                  {results.overall
                    ? '✅ All Services Connected'
                    : '❌ Some Services Failed'}
                </ThemedText>
              </View>

              {renderTestResult('Authentication', results.auth)}
              {renderTestResult('Firestore Database', results.firestore)}
              {renderTestResult('Firebase Storage', results.storage)}
            </View>
          )}
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    marginBottom: 20,
    lineHeight: 24,
  },
  testList: {
    marginBottom: 30,
    paddingLeft: 10,
  },
  testItem: {
    fontSize: 16,
    marginBottom: 8,
    lineHeight: 24,
  },
  testButton: {
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
  },
  testButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  resultsContainer: {
    marginTop: 20,
  },
  resultsTitle: {
    fontSize: 20,
    marginBottom: 15,
  },
  overallStatus: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    alignItems: 'center',
  },
  overallStatusText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  resultCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  resultTitle: {
    fontSize: 18,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  resultMessage: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  detailsContainer: {
    marginTop: 8,
    padding: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 6,
  },
  detailsTitle: {
    fontSize: 14,
    marginBottom: 6,
  },
  detailsText: {
    fontSize: 12,
    fontFamily: 'monospace',
    lineHeight: 18,
  },
});

