import { View, Text, StyleSheet, Image } from 'react-native';
import Logo from './Logo';

interface DigitalPassProps {
  visitorName: string;
  visitorPhone: string;
  company?: string;
  hostName: string;
  photoUrl?: string;
  tenantName?: string;
  checkInTime: string;
  validUntil: string;
}

export default function DigitalPass({
  visitorName,
  visitorPhone,
  company,
  hostName,
  photoUrl,
  tenantName,
  checkInTime,
  validUntil,
}: DigitalPassProps) {
  return (
    <View style={styles.pass}>
      <View style={styles.header}>
        <Logo size={50} />
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>VISITOR PASS</Text>
          <Text style={styles.headerSubtitle}>Kalyani Visitor Management</Text>
        </View>
      </View>

      <View style={styles.content}>
        {photoUrl && (
          <View style={styles.photoContainer}>
            <Image source={{ uri: photoUrl }} style={styles.photo} />
          </View>
        )}

        <View style={styles.infoSection}>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Name:</Text>
            <Text style={styles.value}>{visitorName}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Phone:</Text>
            <Text style={styles.value}>{visitorPhone}</Text>
          </View>

          {company && (
            <View style={styles.infoRow}>
              <Text style={styles.label}>Company:</Text>
              <Text style={styles.value}>{company}</Text>
            </View>
          )}

          <View style={styles.infoRow}>
            <Text style={styles.label}>Host:</Text>
            <Text style={styles.value}>{hostName}</Text>
          </View>

          {tenantName && (
            <View style={styles.infoRow}>
              <Text style={styles.label}>Visiting:</Text>
              <Text style={styles.value}>{tenantName}</Text>
            </View>
          )}
        </View>

        <View style={styles.validitySection}>
          <View style={styles.validityRow}>
            <Text style={styles.validityLabel}>Check-In:</Text>
            <Text style={styles.validityValue}>{checkInTime}</Text>
          </View>
          <View style={styles.validityRow}>
            <Text style={styles.validityLabel}>Valid Until:</Text>
            <Text style={styles.validityValue}>{validUntil}</Text>
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Please display this pass at security checkpoints</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pass: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#6B625A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#6B625A',
    padding: 20,
  },
  headerLogo: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLogoText: {
    fontSize: 28,
    fontFamily: 'Playfair-Bold',
    color: '#FFFFFF',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'Playfair-Bold',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#E8E3DB',
  },
  content: {
    padding: 20,
  },
  photoContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: '#6B625A',
  },
  infoSection: {
    gap: 12,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E3DB',
  },
  label: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: '#6B625A',
  },
  value: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    color: '#2C2826',
    flex: 1,
    textAlign: 'right',
  },
  validitySection: {
    backgroundColor: '#F5F3EF',
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  validityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  validityLabel: {
    fontSize: 13,
    fontFamily: 'Inter-Medium',
    color: '#6B625A',
  },
  validityValue: {
    fontSize: 13,
    fontFamily: 'Inter-Bold',
    color: '#2C2826',
  },
  footer: {
    backgroundColor: '#f59e0b',
    padding: 12,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 11,
    fontFamily: 'Inter-Medium',
    color: '#FFFFFF',
    textAlign: 'center',
  },
});
