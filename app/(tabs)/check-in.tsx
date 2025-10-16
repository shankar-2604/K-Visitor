import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Platform,
  Image,
  Alert,
} from 'react-native';
import { LogIn, LogOut as LogOutIcon, Plus, X, Search, Camera, Download, Share2, ChevronDown, CreditCard as Edit } from 'lucide-react-native';
import Logo from '@/components/Logo';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Linking from 'expo-linking';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import DigitalPass from '@/components/DigitalPass';
import { generatePassHTML } from '@/lib/passGenerator';
import { uploadVisitorPhoto } from '@/lib/photoStorage';

interface VisitorLog {
  id: string;
  check_in_time: string;
  check_out_time: string | null;
  status: string;
  visitors: {
    id: string;
    full_name: string;
    phone: string;
    from_company: string | null;
    photo_url: string | null;
    host_employee_name: string | null;
    host_contact_number: string | null;
  } | null;
  tenants: {
    company_name: string;
  } | null;
}

interface PreRegisteredVisitor {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  from_company: string | null;
  host_employee_name: string;
  host_contact_number: string | null;
  purpose: string | null;
  visit_date: string;
  visit_time: string | null;
  tenant_id: string | null;
  tenants?: {
    company_name: string;
  } | null;
}

interface Tenant {
  id: string;
  company_name: string;
}

export default function CheckIn() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeVisitors, setActiveVisitors] = useState<VisitorLog[]>([]);
  const [preRegisteredVisitors, setPreRegisteredVisitors] = useState<PreRegisteredVisitor[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'active' | 'preregistered'>('active');
  const [showCamera, setShowCamera] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<any>(null);
  const [generatedPass, setGeneratedPass] = useState<any>(null);
  const [showPassDownloadModal, setShowPassDownloadModal] = useState(false);
  const [showFormatModal, setShowFormatModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedLog, setSelectedLog] = useState<VisitorLog | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    visitor_id: '',
    phone: '',
    host_contact_number: '',
  });

  const [walkInForm, setWalkInForm] = useState({
    full_name: '',
    phone: '',
    from_company: '',
    host_employee_name: '',
    host_contact_number: '',
    purpose: '',
    tenant_id: '',
    photo_url: '',
    government_id: '',
  });
  const [showTenantPicker, setShowTenantPicker] = useState(false);
  const [showPurposePicker, setShowPurposePicker] = useState(false);
  const [preRegVisitorCheckingIn, setPreRegVisitorCheckingIn] = useState<PreRegisteredVisitor | null>(null);

  useEffect(() => {
    fetchActiveVisitors();
    fetchPreRegisteredVisitors();
    fetchTenants();
  }, []);

  const fetchActiveVisitors = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('visitor_logs')
        .select('*, visitors(id, full_name, phone, from_company, photo_url, host_employee_name, host_contact_number), tenants(company_name)')
        .eq('status', 'checked_in')
        .order('check_in_time', { ascending: false });

      if (fetchError) throw fetchError;
      setActiveVisitors(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPreRegisteredVisitors = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      const { data: allVisitors, error: fetchError } = await supabase
        .from('visitors')
        .select('*, tenants(company_name)')
        .eq('is_pre_registered', true)
        .gte('visit_date', today)
        .order('visit_date', { ascending: true });

      if (fetchError) throw fetchError;

      const { data: checkedInLogs } = await supabase
        .from('visitor_logs')
        .select('visitor_id')
        .in('visitor_id', (allVisitors || []).map(v => v.id));

      const checkedInIds = new Set((checkedInLogs || []).map(log => log.visitor_id));

      const uncheckedVisitors = (allVisitors || []).filter(v => !checkedInIds.has(v.id));

      setPreRegisteredVisitors(uncheckedVisitors);
    } catch (err: any) {
      console.error('Error fetching pre-registered visitors:', err);
    }
  };

  const fetchTenants = async () => {
    try {
      const { data, error: fetchError } = await supabase
        .from('tenants')
        .select('id, company_name')
        .eq('active', true);

      if (fetchError) throw fetchError;
      setTenants(data || []);
    } catch (err: any) {
      console.error('Error fetching tenants:', err);
    }
  };

  const handleTakePhoto = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Permission Required', 'Camera permission is required to take photos');
        return;
      }
    }
    setShowCamera(true);
  };

  const handleCapturePhoto = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.7,
          base64: true,
        });
        const photoDataUrl = `data:image/jpeg;base64,${photo.base64}`;
        setCapturedPhoto(photoDataUrl);
        setWalkInForm({ ...walkInForm, photo_url: photoDataUrl });
        setShowCamera(false);
      } catch (err: any) {
        setError('Failed to capture photo');
        console.error(err);
      }
    }
  };

  const handleRemovePhoto = () => {
    setCapturedPhoto(null);
    setWalkInForm({ ...walkInForm, photo_url: '' });
  };

  const getPassValidityTime = () => {
    const today = new Date();
    today.setHours(20, 0, 0, 0);
    return today.toISOString();
  };

  const formatPassData = (log: VisitorLog) => {
    const validUntil = new Date(log.check_in_time);
    validUntil.setHours(20, 0, 0, 0);

    return {
      visitorName: log.visitors?.full_name || '',
      visitorPhone: log.visitors?.phone || '',
      company: log.visitors?.from_company || '',
      hostName: log.visitors?.host_employee_name || '',
      photoUrl: log.visitors?.photo_url || '',
      tenantName: log.tenants?.company_name || '',
      checkInTime: new Date(log.check_in_time).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      validUntil: validUntil.toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    };
  };

  const handleDownloadPass = (log: VisitorLog) => {
    setSelectedLog(log);
    setShowPassDownloadModal(true);
  };

  const downloadAsHTML = async (log: VisitorLog) => {
    try {
      const passData = formatPassData(log);
      const htmlContent = generatePassHTML(passData);

      if (Platform.OS === 'web') {
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `visitor-pass-${passData.visitorName.replace(/\s+/g, '-')}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setSuccess('Pass downloaded as HTML! Open it in a browser to print as PDF.');
        setShowFormatModal(false);
      } else {
        Alert.alert('Download', 'Pass download is available on web platform');
      }
    } catch (err: any) {
      setError('Failed to download pass');
      console.error(err);
    }
  };

  const downloadAsPDF = async (log: VisitorLog) => {
    try {
      const passData = formatPassData(log);
      console.log('Pass data for PDF:', passData);
      const htmlContent = generatePassHTML(passData);

      if (Platform.OS === 'web') {
        const printWindow = window.open('', '_blank', 'width=800,height=600');
        if (printWindow) {
          printWindow.document.write(htmlContent);
          printWindow.document.close();

          setTimeout(() => {
            printWindow.focus();
            printWindow.print();
          }, 2000);

          setSuccess('Print dialog will open shortly. Select "Save as PDF" as destination.');
          setShowPassDownloadModal(false);
        } else {
          setError('Popup blocked. Please allow popups for this site.');
        }
      } else {
        Alert.alert('Download', 'PDF download is available on web platform');
      }
    } catch (err: any) {
      setError('Failed to generate PDF');
      console.error(err);
    }
  };

  const downloadAsImage = async (log: VisitorLog) => {
    try {
      const passData = formatPassData(log);
      console.log('Pass data for Image:', passData);
      const htmlContent = generatePassHTML(passData);

      if (Platform.OS === 'web') {
        const viewWindow = window.open('', '_blank', 'width=800,height=600');
        if (viewWindow) {
          viewWindow.document.write(htmlContent);
          viewWindow.document.close();

          setTimeout(() => {
            viewWindow.focus();
          }, 1000);

          setSuccess('Pass opened in new window. Right-click on the pass to save as image.');
          setShowPassDownloadModal(false);
        } else {
          setError('Popup blocked. Please allow popups for this site.');
        }
      } else {
        Alert.alert('Download', 'Image download is available on web platform');
      }
    } catch (err: any) {
      setError('Failed to generate image');
      console.error(err);
    }
  };

  const handleShareWhatsApp = async (log: VisitorLog) => {
    try {
      setSelectedLog(log);
      setShowShareModal(true);
    } catch (err: any) {
      setError('Failed to open share options');
      console.error(err);
    }
  };

  const sharePassViaWhatsApp = async (log: VisitorLog, recipient: 'visitor' | 'host') => {
    try {
      const passData = formatPassData(log);
      const visitorPhone = log.visitors?.phone?.replace(/\D/g, '') || '';
      const hostPhone = log.visitors?.host_contact_number?.replace(/\D/g, '') || '';

      let message = '';
      let targetPhone: string = '';

      if (recipient === 'visitor') {
        message = `
🎫 *K-VISITOR PASS*

📝 *Visitor Details:*
Name: ${passData.visitorName}
Phone: ${passData.visitorPhone}
${passData.company ? `Company: ${passData.company}` : ''}

👤 *Host Information:*
Host: ${passData.hostName}
${passData.tenantName ? `Visiting: ${passData.tenantName}` : ''}

⏰ *Validity:*
Check-In: ${passData.checkInTime}
Valid Until: ${passData.validUntil}

✅ Please display this pass at security checkpoints
        `.trim();
        targetPhone = visitorPhone;
      } else {
        message = `
👋 *You Have a Visitor!*

📝 *Visitor Details:*
Name: ${passData.visitorName}
Phone: ${passData.visitorPhone}
${passData.company ? `Company: ${passData.company}` : ''}

⏰ *Arrival Information:*
Check-In Time: ${passData.checkInTime}
${passData.tenantName ? `Location: ${passData.tenantName}` : ''}

ℹ️ Your visitor has been checked in and is waiting to meet you.
        `.trim();
        targetPhone = hostPhone;
      }

      if (!targetPhone) {
        setError(`${recipient === 'visitor' ? 'Visitor' : 'Host'} phone number not available`);
        return;
      }

      const whatsappUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;

      if (Platform.OS === 'web') {
        window.open(whatsappUrl, '_blank');
      } else {
        const canOpen = await Linking.canOpenURL(whatsappUrl);
        if (canOpen) {
          await Linking.openURL(whatsappUrl);
        } else {
          Alert.alert('Error', 'WhatsApp is not available on this device');
        }
      }

      setSuccess(`Message sent to ${recipient} via WhatsApp`);
      setShowShareModal(false);
    } catch (err: any) {
      setError('Failed to share via WhatsApp');
      console.error(err);
    }
  };

  const handleWalkInCheckIn = async () => {
    if (!walkInForm.full_name || !walkInForm.phone || !walkInForm.host_employee_name) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const phoneWithPrefix = `+91${walkInForm.phone}`;
      const phoneWithoutPrefix = walkInForm.phone.replace(/^\+91/, '');

      let blacklistQuery = supabase
        .from('blacklist')
        .select('*');

      if (walkInForm.phone) {
        blacklistQuery = blacklistQuery.or(`phone.eq.${phoneWithPrefix},phone.eq.${phoneWithoutPrefix}`);
      }

      const { data: blacklistCheck } = await blacklistQuery.limit(1);

      if (blacklistCheck && blacklistCheck.length > 0) {
        setError(`⚠️ BLOCKED: This visitor is blacklisted. Reason: ${blacklistCheck[0].reason}`);
        setLoading(false);
        return;
      }

      // Upload photo to Supabase Storage if present
      let photoStorageUrl: string | null = null;
      if (walkInForm.photo_url && walkInForm.photo_url.startsWith('data:image')) {
        photoStorageUrl = await uploadVisitorPhoto(walkInForm.photo_url, walkInForm.full_name);
        if (!photoStorageUrl) {
          console.warn('Photo upload failed, continuing without photo');
        }
      }

      let visitorId: string;

      if (preRegVisitorCheckingIn) {
        const { error: updateError } = await supabase
          .from('visitors')
          .update({
            phone: `+91${walkInForm.phone}`,
            photo_url: photoStorageUrl || null,
            government_id: walkInForm.government_id || null,
            from_company: walkInForm.from_company || null,
            host_contact_number: walkInForm.host_contact_number ? `+91${walkInForm.host_contact_number}` : null,
            purpose: walkInForm.purpose || null,
            tenant_id: walkInForm.tenant_id || null,
          })
          .eq('id', preRegVisitorCheckingIn.id);

        if (updateError) throw updateError;
        visitorId = preRegVisitorCheckingIn.id;
      } else {
        const qrCode = `WALKIN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const today = new Date().toISOString().split('T')[0];

        const { data: visitorData, error: visitorError } = await supabase
          .from('visitors')
          .insert([{
            full_name: walkInForm.full_name,
            phone: `+91${walkInForm.phone}`,
            from_company: walkInForm.from_company || null,
            host_employee_name: walkInForm.host_employee_name,
            host_contact_number: walkInForm.host_contact_number ? `+91${walkInForm.host_contact_number}` : null,
            purpose: walkInForm.purpose || null,
            tenant_id: walkInForm.tenant_id || null,
            campus_id: null,
            building_id: null,
            qr_code: qrCode,
            visit_date: today,
            is_pre_registered: false,
            email: null,
            photo_url: photoStorageUrl || null,
            government_id: walkInForm.government_id || null,
          }])
          .select()
          .single();

        if (visitorError) throw visitorError;
        visitorId = visitorData.id;
      }

      const validity = new Date();
      validity.setHours(validity.getHours() + 8);

      const { error: logError } = await supabase.from('visitor_logs').insert({
        visitor_id: visitorId,
        tenant_id: walkInForm.tenant_id || null,
        checked_in_by: user?.id,
        pass_validity: validity.toISOString(),
        status: 'checked_in',
      });

      if (logError) throw logError;

      const message = preRegVisitorCheckingIn
        ? `${preRegVisitorCheckingIn.full_name} checked in successfully!`
        : 'Walk-in visitor checked in successfully!';

      setSuccess(message);
      setModalVisible(false);
      setCapturedPhoto(null);
      setPreRegVisitorCheckingIn(null);
      setWalkInForm({
        full_name: '',
        phone: '',
        from_company: '',
        host_employee_name: '',
        host_contact_number: '',
        purpose: '',
        tenant_id: '',
        photo_url: '',
        government_id: '',
      });
      fetchActiveVisitors();
      fetchPreRegisteredVisitors();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePreRegisteredCheckIn = (visitor: PreRegisteredVisitor) => {
    setPreRegVisitorCheckingIn(visitor);
    const phoneWithoutPrefix = visitor.phone.startsWith('+91') ? visitor.phone.substring(3) : visitor.phone;
    const hostPhoneWithoutPrefix = visitor.host_contact_number?.startsWith('+91')
      ? visitor.host_contact_number.substring(3)
      : visitor.host_contact_number || '';
    setWalkInForm({
      full_name: visitor.full_name,
      phone: phoneWithoutPrefix,
      from_company: visitor.from_company || '',
      host_employee_name: visitor.host_employee_name,
      host_contact_number: hostPhoneWithoutPrefix,
      purpose: visitor.purpose || '',
      tenant_id: visitor.tenant_id || '',
      photo_url: '',
      government_id: '',
    });
    setModalVisible(true);
  };

  const handleEditVisitor = (log: VisitorLog) => {
    if (!log.visitors) return;

    const phoneWithoutPrefix = log.visitors.phone?.startsWith('+91')
      ? log.visitors.phone.substring(3)
      : log.visitors.phone || '';

    const hostPhoneWithoutPrefix = log.visitors.host_contact_number?.startsWith('+91')
      ? log.visitors.host_contact_number.substring(3)
      : log.visitors.host_contact_number || '';

    setEditForm({
      visitor_id: log.visitors.id,
      phone: phoneWithoutPrefix,
      host_contact_number: hostPhoneWithoutPrefix,
    });
    setShowEditModal(true);
  };

  const handleUpdateVisitor = async () => {
    try {
      setLoading(true);

      const phoneWithPrefix = editForm.phone.startsWith('+91')
        ? editForm.phone
        : `+91${editForm.phone}`;

      const hostPhoneWithPrefix = editForm.host_contact_number
        ? (editForm.host_contact_number.startsWith('+91')
            ? editForm.host_contact_number
            : `+91${editForm.host_contact_number}`)
        : null;

      const { error: updateError } = await supabase
        .from('visitors')
        .update({
          phone: phoneWithPrefix,
          host_contact_number: hostPhoneWithPrefix,
        })
        .eq('id', editForm.visitor_id);

      if (updateError) throw updateError;

      setSuccess('Visitor details updated successfully!');
      setShowEditModal(false);
      fetchActiveVisitors();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async (logId: string) => {
    try {
      setLoading(true);
      const { error: updateError } = await supabase
        .from('visitor_logs')
        .update({
          check_out_time: new Date().toISOString(),
          checked_out_by: user?.id,
          status: 'checked_out',
        })
        .eq('id', logId);

      if (updateError) throw updateError;

      setSuccess('Visitor checked out successfully!');
      fetchActiveVisitors();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredVisitors = activeVisitors.filter(
    (log) =>
      log.visitors &&
      (log.visitors.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.visitors.phone.includes(searchQuery))
  );

  const filteredPreRegistered = preRegisteredVisitors.filter(
    (visitor) =>
      visitor.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      visitor.phone.includes(searchQuery)
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Logo size={40} />
          <Text style={styles.title}>Check-In / Out</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
          <Plus size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {success && (
        <View style={styles.successBanner}>
          <Text style={styles.successText}>{success}</Text>
        </View>
      )}

      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, viewMode === 'active' && styles.tabActive]}
          onPress={() => setViewMode('active')}>
          <Text style={[styles.tabText, viewMode === 'active' && styles.tabTextActive]}>
            Active ({activeVisitors.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, viewMode === 'preregistered' && styles.tabActive]}
          onPress={() => setViewMode('preregistered')}>
          <Text style={[styles.tabText, viewMode === 'preregistered' && styles.tabTextActive]}>
            Pre-Registered ({preRegisteredVisitors.length})
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Search size={20} color="#FF7A5C" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or phone..."
          placeholderTextColor="#9CA3AF"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <ScrollView style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FF7A5C" />
          </View>
        ) : viewMode === 'active' ? (
          filteredVisitors.length === 0 ? (
            <View style={styles.emptyState}>
              <LogIn size={48} color="#FFC2B9" />
              <Text style={styles.emptyTitle}>No Active Visitors</Text>
              <Text style={styles.emptyText}>Check in walk-in visitors using the + button</Text>
            </View>
          ) : (
            filteredVisitors.map((log) => (
              <View key={log.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    {log.visitors?.photo_url && (
                      <Image
                        source={{ uri: log.visitors.photo_url }}
                        style={styles.visitorPhoto}
                      />
                    )}
                    <Text style={styles.visitorName}>{log.visitors?.full_name}</Text>
                  </View>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>Active</Text>
                  </View>
                </View>

                <View style={styles.visitorDetailsContainer}>
                  <Text style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Mobile: </Text>
                    <Text style={styles.detailValue}>{log.visitors?.phone}</Text>
                  </Text>
                  <Text style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Host: </Text>
                    <Text style={styles.detailValue}>{log.visitors?.host_employee_name}</Text>
                  </Text>
                  {log.visitors?.host_contact_number && (
                    <Text style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Host Contact: </Text>
                      <Text style={styles.detailValue}>{log.visitors.host_contact_number}</Text>
                    </Text>
                  )}
                  {log.visitors?.from_company && (
                    <Text style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Company: </Text>
                      <Text style={styles.detailValue}>{log.visitors.from_company}</Text>
                    </Text>
                  )}
                  <Text style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Check-In Time: </Text>
                    <Text style={styles.detailValue}>{new Date(log.check_in_time).toLocaleString()}</Text>
                  </Text>
                  {log.tenants && (
                    <Text style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Visiting: </Text>
                      <Text style={styles.detailValue}>{log.tenants.company_name}</Text>
                    </Text>
                  )}
                </View>

                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={styles.passActionButton}
                    onPress={() => handleDownloadPass(log)}>
                    <Download size={18} color="#2563eb" />
                    <Text style={styles.passActionText}>Pass</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.passActionButton}
                    onPress={() => handleShareWhatsApp(log)}>
                    <Share2 size={18} color="#10b981" />
                    <Text style={styles.passActionText}>Share</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.passActionButton}
                    onPress={() => handleEditVisitor(log)}>
                    <Edit size={18} color="#FF9A6C" />
                    <Text style={styles.passActionText}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.checkoutButton}
                    onPress={() => handleCheckOut(log.id)}>
                    <LogOutIcon size={18} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )
        ) : (
          filteredPreRegistered.length === 0 ? (
            <View style={styles.emptyState}>
              <LogIn size={48} color="#FFC2B9" />
              <Text style={styles.emptyTitle}>No Pre-Registered Visitors</Text>
              <Text style={styles.emptyText}>Pre-registered visitors will appear here</Text>
            </View>
          ) : (
            filteredPreRegistered.map((visitor) => (
              <View key={visitor.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.visitorName}>{visitor.full_name}</Text>
                  <Text style={styles.visitorDate}>{visitor.visit_date}</Text>
                </View>

                <View style={styles.visitorDetailsContainer}>
                  <Text style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Mobile: </Text>
                    <Text style={styles.detailValue}>{visitor.phone}</Text>
                  </Text>
                  <Text style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Host: </Text>
                    <Text style={styles.detailValue}>{visitor.host_employee_name}</Text>
                  </Text>
                  {visitor.from_company && (
                    <Text style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Company: </Text>
                      <Text style={styles.detailValue}>{visitor.from_company}</Text>
                    </Text>
                  )}
                  {visitor.tenants && (
                    <Text style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Visiting: </Text>
                      <Text style={styles.detailValue}>{visitor.tenants.company_name}</Text>
                    </Text>
                  )}
                  {visitor.visit_time && (
                    <Text style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Time: </Text>
                      <Text style={styles.detailValue}>{visitor.visit_time}</Text>
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  style={styles.checkinButton}
                  onPress={() => handlePreRegisteredCheckIn(visitor)}>
                  <LogIn size={20} color="#FFFFFF" />
                  <Text style={styles.checkinButtonText}>Check In</Text>
                </TouchableOpacity>
              </View>
            ))
          )
        )}
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {preRegVisitorCheckingIn ? 'Complete Check-In' : 'Walk-In Check-In'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setModalVisible(false);
                  setPreRegVisitorCheckingIn(null);
                }}>
                <X size={24} color="#171717" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm}>
              <Text style={styles.inputLabel}>Visitor Photo</Text>
              {capturedPhoto ? (
                <View style={styles.photoPreview}>
                  <Image source={{ uri: capturedPhoto }} style={styles.photoImage} />
                  <TouchableOpacity style={styles.removePhotoButton} onPress={handleRemovePhoto}>
                    <X size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={styles.captureButton} onPress={handleTakePhoto}>
                  <Camera size={24} color="#FF7A5C" />
                  <Text style={styles.captureButtonText}>Take Photo</Text>
                </TouchableOpacity>
              )}

              <Text style={styles.inputLabel}>Full Name *</Text>
              <TextInput
                style={styles.input}
                value={walkInForm.full_name}
                onChangeText={(text) => setWalkInForm({ ...walkInForm, full_name: text })}
                placeholder="Visitor's name"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={styles.inputLabel}>Phone *</Text>
              <View style={styles.phoneInputContainer}>
                <Text style={styles.phonePrefix}>+91</Text>
                <TextInput
                  style={styles.phoneInput}
                  value={walkInForm.phone}
                  onChangeText={(text) => {
                    const cleaned = text.replace(/[^0-9]/g, '');
                    if (cleaned.length <= 10) {
                      setWalkInForm({ ...walkInForm, phone: cleaned });
                    }
                  }}
                  placeholder="Mobile number"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>

              <Text style={styles.inputLabel}>Company</Text>
              <TextInput
                style={styles.input}
                value={walkInForm.from_company}
                onChangeText={(text) => setWalkInForm({ ...walkInForm, from_company: text })}
                placeholder="Visitor's company"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={styles.inputLabel}>Host Employee *</Text>
              <TextInput
                style={styles.input}
                value={walkInForm.host_employee_name}
                onChangeText={(text) =>
                  setWalkInForm({ ...walkInForm, host_employee_name: text })
                }
                placeholder="Who they're visiting"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={styles.inputLabel}>Host Contact Number</Text>
              <View style={styles.phoneInputContainer}>
                <Text style={styles.phonePrefix}>+91</Text>
                <TextInput
                  style={styles.phoneInput}
                  value={walkInForm.host_contact_number}
                  onChangeText={(text) => {
                    const cleaned = text.replace(/[^0-9]/g, '');
                    if (cleaned.length <= 10) {
                      setWalkInForm({ ...walkInForm, host_contact_number: cleaned });
                    }
                  }}
                  placeholder="Host mobile number"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>

              <Text style={styles.inputLabel}>Visiting Tenant</Text>
              <TouchableOpacity
                style={styles.dropdownInput}
                onPress={() => setShowTenantPicker(true)}>
                <Text style={walkInForm.tenant_id ? styles.dropdownText : styles.dropdownPlaceholder}>
                  {walkInForm.tenant_id
                    ? tenants.find((t) => t.id === walkInForm.tenant_id)?.company_name
                    : 'Select tenant'}
                </Text>
                <ChevronDown size={20} color="#FF7A5C" />
              </TouchableOpacity>

              <Text style={styles.inputLabel}>Government ID</Text>
              <TextInput
                style={styles.input}
                value={walkInForm.government_id}
                onChangeText={(text) => setWalkInForm({ ...walkInForm, government_id: text })}
                placeholder="Passport / License / ID Number"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={styles.inputLabel}>Purpose *</Text>
              <TouchableOpacity
                style={styles.dropdownInput}
                onPress={() => setShowPurposePicker(true)}>
                <Text style={walkInForm.purpose ? styles.dropdownText : styles.dropdownPlaceholder}>
                  {walkInForm.purpose || 'Select purpose'}
                </Text>
                <ChevronDown size={20} color="#FF7A5C" />
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                onPress={handleWalkInCheckIn}
                disabled={loading}>
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitButtonText}>Check In</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showCamera}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowCamera(false)}>
        <View style={styles.cameraContainer}>
          <CameraView style={styles.camera} facing="front" ref={cameraRef}>
            <View style={styles.cameraControls}>
              <TouchableOpacity
                style={styles.cameraCloseButton}
                onPress={() => setShowCamera(false)}>
                <X size={28} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.cameraCaptureButton} onPress={handleCapturePhoto}>
                <View style={styles.cameraCaptureInner} />
              </TouchableOpacity>
            </View>
          </CameraView>
        </View>
      </Modal>

      <Modal
        visible={showPassDownloadModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowPassDownloadModal(false)}>
        <View style={styles.formatModalOverlay}>
          <View style={styles.formatModalContent}>
            <View style={styles.formatModalHeader}>
              <Text style={styles.formatModalTitle}>Download Pass</Text>
              <TouchableOpacity onPress={() => setShowPassDownloadModal(false)}>
                <X size={24} color="#171717" />
              </TouchableOpacity>
            </View>

            <View style={styles.formatOptions}>
              <TouchableOpacity
                style={styles.formatOption}
                onPress={() => selectedLog && downloadAsPDF(selectedLog)}>
                <View style={styles.formatIconContainer}>
                  <Download size={28} color="#EF4444" />
                </View>
                <Text style={styles.formatOptionTitle}>Save as PDF</Text>
                <Text style={styles.formatOptionDesc}>Download pass in PDF format</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.formatOption}
                onPress={() => selectedLog && downloadAsImage(selectedLog)}>
                <View style={styles.formatIconContainer}>
                  <Download size={28} color="#10b981" />
                </View>
                <Text style={styles.formatOptionTitle}>View Pass as JPG</Text>
                <Text style={styles.formatOptionDesc}>View and download as image</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showShareModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowShareModal(false)}>
        <View style={styles.formatModalOverlay}>
          <View style={styles.formatModalContent}>
            <View style={styles.formatModalHeader}>
              <Text style={styles.formatModalTitle}>Share Pass</Text>
              <TouchableOpacity onPress={() => setShowShareModal(false)}>
                <X size={24} color="#171717" />
              </TouchableOpacity>
            </View>

            <View style={styles.formatOptions}>
              <TouchableOpacity
                style={styles.formatOption}
                onPress={() => selectedLog && sharePassViaWhatsApp(selectedLog, 'visitor')}>
                <View style={styles.formatIconContainer}>
                  <Share2 size={28} color="#25D366" />
                </View>
                <Text style={styles.formatOptionTitle}>Share to Visitor</Text>
                <Text style={styles.formatOptionDesc}>Send pass to visitor via WhatsApp</Text>
              </TouchableOpacity>

              {selectedLog?.visitors?.host_contact_number && (
                <TouchableOpacity
                  style={styles.formatOption}
                  onPress={() => selectedLog && sharePassViaWhatsApp(selectedLog, 'host')}>
                  <View style={styles.formatIconContainer}>
                    <Share2 size={28} color="#0088cc" />
                  </View>
                  <Text style={styles.formatOptionTitle}>Share to Host</Text>
                  <Text style={styles.formatOptionDesc}>Notify host about visitor arrival</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showEditModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditModal(false)}>
        <View style={styles.formatModalOverlay}>
          <View style={styles.formatModalContent}>
            <View style={styles.formatModalHeader}>
              <Text style={styles.formatModalTitle}>Edit Visitor Details</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <X size={24} color="#171717" />
              </TouchableOpacity>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Visitor Phone Number</Text>
              <TextInput
                style={styles.input}
                value={editForm.phone}
                onChangeText={(text) => setEditForm({ ...editForm, phone: text })}
                placeholder="Enter phone number"
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Host Contact Number (Optional)</Text>
              <View style={styles.phoneInputContainer}>
                <Text style={styles.phonePrefix}>+91</Text>
                <TextInput
                  style={styles.phoneInput}
                  value={editForm.host_contact_number}
                  onChangeText={(text) => {
                    const cleaned = text.replace(/[^0-9]/g, '').slice(0, 10);
                    setEditForm({ ...editForm, host_contact_number: cleaned });
                  }}
                  placeholder="Enter host contact number"
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>
            </View>

            <View style={styles.formatOptions}>
              <TouchableOpacity
                style={[styles.formatOption, styles.saveButton]}
                onPress={handleUpdateVisitor}>
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showTenantPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowTenantPicker(false)}>
        <View style={styles.pickerModalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Tenant</Text>
              <TouchableOpacity onPress={() => setShowTenantPicker(false)}>
                <X size={24} color="#171717" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerModalList}>
              {tenants.map((tenant) => (
                <TouchableOpacity
                  key={tenant.id}
                  style={[
                    styles.pickerModalOption,
                    walkInForm.tenant_id === tenant.id && styles.pickerModalOptionSelected,
                  ]}
                  onPress={() => {
                    setWalkInForm({ ...walkInForm, tenant_id: tenant.id });
                    setShowTenantPicker(false);
                  }}>
                  <Text
                    style={[
                      styles.pickerModalOptionText,
                      walkInForm.tenant_id === tenant.id && styles.pickerModalOptionTextSelected,
                    ]}>
                    {tenant.company_name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showPurposePicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPurposePicker(false)}>
        <View style={styles.pickerModalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Purpose</Text>
              <TouchableOpacity onPress={() => setShowPurposePicker(false)}>
                <X size={24} color="#171717" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerModalList}>
              {['Official', 'Personal', 'Vendor', 'Employee', 'Others'].map((purposeOption) => (
                <TouchableOpacity
                  key={purposeOption}
                  style={[
                    styles.pickerModalOption,
                    walkInForm.purpose === purposeOption && styles.pickerModalOptionSelected,
                  ]}
                  onPress={() => {
                    setWalkInForm({ ...walkInForm, purpose: purposeOption });
                    setShowPurposePicker(false);
                  }}>
                  <Text
                    style={[
                      styles.pickerModalOptionText,
                      walkInForm.purpose === purposeOption && styles.pickerModalOptionTextSelected,
                    ]}>
                    {purposeOption}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    backgroundColor: '#FF7A5C',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontFamily: 'Oswald-Bold',
    color: '#FFFFFF',
  },
  addButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
  },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#FCA5A5',
  },
  errorText: {
    color: '#991B1B',
    fontFamily: 'Montserrat-Medium',
    fontSize: 14,
    textAlign: 'center',
  },
  successBanner: {
    backgroundColor: '#FFE8E3',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#6EE7B7',
  },
  successText: {
    color: '#065F46',
    fontFamily: 'Montserrat-Medium',
    fontSize: 14,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: 'Playfair-Bold',
    color: '#171717',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: '#FF7A5C',
    marginTop: 8,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  visitorPhoto: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#FF7A5C',
  },
  visitorName: {
    fontSize: 18,
    fontFamily: 'Playfair-Bold',
    color: '#171717',
    flex: 1,
  },
  statusBadge: {
    backgroundColor: '#FFE8E3',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Montserrat-Bold',
    color: '#065F46',
  },
  cardRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#FF7A5C',
    width: 100,
  },
  value: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
    flex: 1,
  },
  compactInfo: {
    fontSize: 13,
    fontFamily: 'Montserrat-Regular',
    color: '#FF7A5C',
    lineHeight: 20,
    marginBottom: 12,
  },
  visitorDetailsContainer: {
    gap: 6,
    marginBottom: 12,
  },
  detailRow: {
    fontSize: 13,
    lineHeight: 18,
  },
  detailLabel: {
    fontFamily: 'Montserrat-SemiBold',
    color: '#FF7A5C',
  },
  detailValue: {
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#FF7A5C',
  },
  tabText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#9CA3AF',
  },
  tabTextActive: {
    color: '#FF7A5C',
    fontFamily: 'Montserrat-Bold',
  },
  visitorDate: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#FF7A5C',
  },
  checkinButton: {
    flexDirection: 'row',
    backgroundColor: '#FF8A7A',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  checkinButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Bold',
    color: '#FFFFFF',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    alignItems: 'center',
  },
  passActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    flex: 1,
    justifyContent: 'center',
  },
  passActionText: {
    fontSize: 13,
    fontFamily: 'Montserrat-SemiBold',
    color: '#171717',
  },
  checkoutButton: {
    backgroundColor: '#EF4444',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
  },
  checkoutButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Bold',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Playfair-Bold',
    color: '#171717',
  },
  modalForm: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#171717',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    paddingLeft: 12,
  },
  phonePrefix: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: '#171717',
    marginRight: 8,
  },
  phoneInput: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    gap: 8,
  },
  pickerOption: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  pickerOptionSelected: {
    backgroundColor: '#FF7A5C',
    borderColor: '#FF7A5C',
  },
  pickerOptionText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
  },
  pickerOptionTextSelected: {
    color: '#FFFFFF',
    fontFamily: 'Montserrat-Medium',
  },
  dropdownInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    marginBottom: 16,
  },
  dropdownText: {
    fontSize: 14,
    fontFamily: 'Montserrat-Medium',
    color: '#171717',
    flex: 1,
  },
  dropdownPlaceholder: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: '#9CA3AF',
    flex: 1,
  },
  pickerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  pickerModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  pickerModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  pickerModalTitle: {
    fontSize: 18,
    fontFamily: 'Playfair-Bold',
    color: '#171717',
  },
  pickerModalList: {
    padding: 16,
  },
  pickerModalOption: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  pickerModalOptionSelected: {
    backgroundColor: '#FF7A5C',
    borderColor: '#FF7A5C',
  },
  pickerModalOptionText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Regular',
    color: '#171717',
  },
  pickerModalOptionTextSelected: {
    color: '#FFFFFF',
    fontFamily: 'Montserrat-SemiBold',
  },
  modalActions: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  cancelButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Medium',
    color: '#FF7A5C',
  },
  submitButton: {
    flex: 1,
    backgroundColor: '#FF8A7A',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Bold',
    color: '#FFFFFF',
  },
  captureButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FF7A5C',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 24,
    marginBottom: 20,
  },
  captureButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-SemiBold',
    color: '#FF7A5C',
  },
  photoPreview: {
    position: 'relative',
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
  },
  removePhotoButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
  },
  cameraControls: {
    flex: 1,
    backgroundColor: 'transparent',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    padding: 40,
  },
  cameraCloseButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraCaptureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  cameraCaptureInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
  },
  formatModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  formatModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  formatModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  formatModalTitle: {
    fontSize: 22,
    fontFamily: 'Playfair-Bold',
    color: '#171717',
  },
  formatModalSubtitle: {
    fontSize: 14,
    fontFamily: 'Montserrat-Regular',
    color: '#FF7A5C',
    marginBottom: 20,
  },
  formatOptions: {
    gap: 12,
  },
  formatOption: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E5E5',
  },
  formatIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#171717',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  formatOptionTitle: {
    fontSize: 18,
    fontFamily: 'Montserrat-Bold',
    color: '#171717',
    marginBottom: 4,
  },
  formatOptionDesc: {
    fontSize: 13,
    fontFamily: 'Montserrat-Regular',
    color: '#FF7A5C',
    textAlign: 'center',
  },
  saveButton: {
    backgroundColor: '#2563eb',
    marginTop: 16,
  },
  saveButtonText: {
    fontSize: 16,
    fontFamily: 'Montserrat-Bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
});
