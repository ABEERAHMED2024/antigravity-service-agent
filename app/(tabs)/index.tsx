import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, ActivityIndicator, Animated, Alert,
  KeyboardAvoidingView, Platform, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { setTraces } from '@/services/traceStore';

// ─── CONFIG ────────────────────────────────────────────────────────────────
const BACKEND_URL = 'https://antigravity-orchestrator-PLACEHOLDER.run.app'; // replaced post-deploy
// For local testing: 'http://10.0.2.2:3001' (Android emulator) or 'http://localhost:3001' (web)

const EXAMPLE_QUERIES = [
  'Mujhe kal subah G-13 mein AC technician chahiye',
  'I need a plumber in F-8 right now, urgent!',
  'Kal sham ko F-7 mein electrician chahiye',
  'G-11 mein aaj carpenter chahiye',
  'DHA mein cleaner chahiye kal morning',
];

const LANGUAGE_FLAGS: Record<string, string> = {
  urdu: '🇵🇰 اردو',
  roman_urdu: '🇵🇰 Roman Urdu',
  english: '🇬🇧 English',
};

// ─── COLOR TOKENS ───────────────────────────────────────────────────────────
const C = {
  bg:        '#0D1B2A',
  surface:   '#122236',
  card:      '#162B42',
  border:    '#1E3A5F',
  accent:    '#4FC3F7',
  accentDim: '#1A4A6E',
  amber:     '#FFB74D',
  green:     '#66BB6A',
  red:       '#EF5350',
  text:      '#E8F4FD',
  textDim:   '#7BA7C7',
  textFaint: '#3A6080',
};

// ─── SUB-COMPONENTS ─────────────────────────────────────────────────────────
function StarRating({ rating }: { rating: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      {[1,2,3,4,5].map(i => (
        <Ionicons
          key={i}
          name={i <= Math.round(rating) ? 'star' : 'star-outline'}
          size={13}
          color={C.amber}
        />
      ))}
      <Text style={{ color: C.amber, fontSize: 13, marginLeft: 4, fontWeight: '600' }}>{rating}</Text>
    </View>
  );
}

function Badge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text style={{ color, fontSize: 11, fontWeight: '700', letterSpacing: 0.4 }}>{label}</Text>
    </View>
  );
}

function ProviderCard({ provider, quote, onBook, onCancel, isAlternate = false }: any) {
  const slideAnim = useRef(new Animated.Value(30)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: 0, duration: 400, delay: isAlternate ? 200 : 0, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, delay: isAlternate ? 200 : 0, useNativeDriver: true }),
    ]).start();
  }, []);

  const initials = provider.name.split(' ').slice(0, 2).map((w: string) => w[0]).join('');

  return (
    <Animated.View style={[
      styles.providerCard,
      isAlternate && styles.providerCardAlt,
      { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
    ]}>
      <View style={styles.providerHeader}>
        <View style={styles.providerAvatar}>
          <Text style={styles.providerAvatarText}>{initials}</Text>
        </View>
        <View style={styles.providerInfo}>
          <Text style={styles.providerName}>{provider.name}</Text>
          <StarRating rating={provider.rating} />
          <Text style={{ color: C.textDim, fontSize: 12, marginTop: 2 }}>
            {provider.reviews} reviews · {provider.experience}y exp
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Badge label="✓ Available" color={C.green} bg="#1B3B1C" />
          <Text style={styles.distanceBadge}>📍 {provider.distance} km</Text>
        </View>
      </View>

      <View style={styles.providerMeta}>
        <View style={styles.metaItem}>
          <Ionicons name="time" size={14} color={C.accent} />
          <Text style={styles.metaText}>~{provider.travelTimeMinutes} min ETA</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="shield-checkmark" size={14} color={C.green} />
          <Text style={styles.metaText}>{Math.round(provider.reliabilityScore * 100)}% reliable</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="trending-up" size={14} color={C.amber} />
          <Text style={styles.metaText}>Score: {provider.matchScore}</Text>
        </View>
      </View>

      {!isAlternate && quote && (
        <View style={styles.quoteBox}>
          <Text style={styles.quoteTitle}>💰 Dynamic Pricing Breakdown</Text>
          <View style={styles.quoteRow}>
            <Text style={styles.quoteLabel}>Base Fee</Text>
            <Text style={styles.quoteValue}>PKR {quote.baseFee}</Text>
          </View>
          <View style={styles.quoteRow}>
            <Text style={styles.quoteLabel}>Distance ({provider.distance} km)</Text>
            <Text style={styles.quoteValue}>PKR {quote.distanceFee}</Text>
          </View>
          {quote.urgencySurge > 0 && (
            <View style={styles.quoteRow}>
              <Text style={[styles.quoteLabel, { color: C.red }]}>⚡ Urgency Surge</Text>
              <Text style={[styles.quoteValue, { color: C.red }]}>PKR {quote.urgencySurge}</Text>
            </View>
          )}
          {quote.nightSurcharge > 0 && (
            <View style={styles.quoteRow}>
              <Text style={[styles.quoteLabel, { color: C.amber }]}>🌙 Night Surcharge</Text>
              <Text style={[styles.quoteValue, { color: C.amber }]}>PKR {quote.nightSurcharge}</Text>
            </View>
          )}
          <View style={[styles.quoteRow, styles.quoteTotalRow]}>
            <Text style={styles.quoteTotalLabel}>Total</Text>
            <Text style={styles.quoteTotalValue}>PKR {quote.totalPrice}</Text>
          </View>
        </View>
      )}

      {!isAlternate && (
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.bookBtn} onPress={onBook}>
            <Ionicons name="checkmark-circle" size={18} color="#fff" />
            <Text style={styles.bookBtnText}>Confirm Booking</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
            <Ionicons name="refresh" size={16} color={C.amber} />
            <Text style={styles.cancelBtnText}>Simulate Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {isAlternate && (
        <Text style={styles.altTag}>Alternative Option</Text>
      )}
    </Animated.View>
  );
}

// ─── MAIN SCREEN ─────────────────────────────────────────────────────────────
export default function RequestScreen() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const [exampleIdx, setExampleIdx] = useState(0);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const scrollRef = useRef<ScrollView>(null);

  // Rotate placeholder examples
  useFocusEffect(useCallback(() => {
    const t = setInterval(() => setExampleIdx(i => (i + 1) % EXAMPLE_QUERIES.length), 4000);
    return () => clearInterval(t);
  }, []));

  const startPulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.85, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  };

  const stopPulse = () => {
    pulseAnim.stopAnimation();
    Animated.timing(pulseAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
  };

  const submitQuery = async () => {
    if (!query.trim()) {
      Alert.alert('Empty Request', 'Please type your service request first.');
      return;
    }
    setLoading(true);
    setResponse(null);
    startPulse();
    try {
      const res = await fetch(`${BACKEND_URL}/api/orchestrate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      setResponse(data);
      if (data.traces) setTraces(data.traces);
      setTimeout(() => scrollRef.current?.scrollTo({ y: 300, animated: true }), 300);
    } catch (error: any) {
      Alert.alert('Connection Error', 'Could not reach the Antigravity backend.\n' + error.message);
    } finally {
      setLoading(false);
      stopPulse();
    }
  };

  const handleConfirmBooking = () => {
    if (!response?.booking) return;
    Alert.alert(
      '✅ Booking Confirmed!',
      `Booking ID: ${response.booking.bookingId}\nProvider: ${response.recommendedProvider.name}\nSlot: ${response.booking.slot}\nTotal: PKR ${response.quote.totalPrice}\n\n${response.booking.reminderScheduled}`,
      [{ text: 'OK' }]
    );
  };

  const handleSimulateCancel = async () => {
    if (!response?.booking?.bookingId) return;
    try {
      await fetch(`${BACKEND_URL}/api/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: response.booking.bookingId }),
      });
      Alert.alert('⚠️ Booking Cancelled', 'Provider cancelled! The Antigravity fallback agent is now re-matching with the next best provider. Check Agent Log tab for details.');
      setResponse((prev: any) => ({
        ...prev,
        booking: { ...prev.booking, status: 'cancelled' }
      }));
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const useExample = () => {
    setQuery(EXAMPLE_QUERIES[exampleIdx]);
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* ── Header ── */}
        <View style={styles.heroHeader}>
          <View style={styles.logoRow}>
            <View style={styles.logoIcon}>
              <Ionicons name="git-network" size={22} color={C.accent} />
            </View>
            <View>
              <Text style={styles.logoTitle}>Antigravity</Text>
              <Text style={styles.logoSub}>AI Service Orchestrator</Text>
            </View>
          </View>
          <Text style={styles.tagline}>خدمت آپ کے قدموں میں</Text>
          <Text style={styles.taglineSub}>Your service, at your doorstep</Text>
        </View>

        {/* ── Input ── */}
        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>What service do you need?</Text>
          <Text style={styles.inputHint}>Try in Urdu, Roman Urdu, or English</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder={EXAMPLE_QUERIES[exampleIdx]}
              placeholderTextColor={C.textFaint}
              value={query}
              onChangeText={setQuery}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              selectionColor={C.accent}
            />
          </View>
          <TouchableOpacity style={styles.exampleChip} onPress={useExample}>
            <Ionicons name="bulb-outline" size={13} color={C.amber} />
            <Text style={styles.exampleChipText}>Use this example</Text>
          </TouchableOpacity>
        </View>

        {/* ── CTA Button ── */}
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <TouchableOpacity
            style={[styles.ctaBtn, loading && styles.ctaBtnDisabled]}
            onPress={submitQuery}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <View style={styles.ctaBtnInner}>
                <ActivityIndicator color="#fff" size="small" />
                <Text style={styles.ctaBtnText}>Antigravity Agents Working...</Text>
              </View>
            ) : (
              <View style={styles.ctaBtnInner}>
                <Ionicons name="search" size={20} color="#fff" />
                <Text style={styles.ctaBtnText}>Find Service Provider</Text>
              </View>
            )}
          </TouchableOpacity>
        </Animated.View>

        {/* ── Pipeline Indicator (while loading) ── */}
        {loading && (
          <View style={styles.pipelineBox}>
            {['🧠 Intent Extraction', '🔍 Provider Matching', '📋 Booking Simulation'].map((step, i) => (
              <View key={i} style={styles.pipelineStep}>
                <ActivityIndicator size="small" color={C.accent} />
                <Text style={styles.pipelineText}>{step}</Text>
              </View>
            ))}
          </View>
        )}

        {/* ── Clarification Needed ── */}
        {response?.status === 'clarification_needed' && (
          <View style={styles.alertCard}>
            <Ionicons name="help-circle" size={24} color={C.amber} />
            <Text style={styles.alertTitle}>Clarification Needed</Text>
            <Text style={styles.alertText}>{response.message}</Text>
            {response.detectedLanguage && (
              <Badge label={`Detected: ${LANGUAGE_FLAGS[response.detectedLanguage] || response.detectedLanguage}`} color={C.amber} bg="#3B2A0A" />
            )}
          </View>
        )}

        {/* ── No Providers ── */}
        {response?.status === 'no_providers' && (
          <View style={styles.alertCard}>
            <Ionicons name="sad-outline" size={24} color={C.red} />
            <Text style={styles.alertTitle}>No Providers Available</Text>
            <Text style={styles.alertText}>{response.message}</Text>
          </View>
        )}

        {/* ── Success: Intent Summary ── */}
        {response?.status === 'success' && response.intent && (
          <View style={styles.intentCard}>
            <View style={styles.intentHeader}>
              <Ionicons name="checkmark-circle" size={18} color={C.green} />
              <Text style={styles.intentTitle}>Request Understood</Text>
              <Badge label={LANGUAGE_FLAGS[response.intent.language] || response.intent.language} color={C.accent} bg={C.accentDim} />
            </View>
            <View style={styles.intentGrid}>
              <View style={styles.intentItem}>
                <Text style={styles.intentKey}>Service</Text>
                <Text style={styles.intentVal}>{response.intent.serviceType}</Text>
              </View>
              <View style={styles.intentItem}>
                <Text style={styles.intentKey}>Location</Text>
                <Text style={styles.intentVal}>{response.intent.location || '—'}</Text>
              </View>
              <View style={styles.intentItem}>
                <Text style={styles.intentKey}>Time</Text>
                <Text style={styles.intentVal}>{response.intent.preferredTime || '—'}</Text>
              </View>
              <View style={styles.intentItem}>
                <Text style={styles.intentKey}>Urgency</Text>
                <Text style={[styles.intentVal, response.intent.urgency === 'high' && { color: C.red }]}>
                  {response.intent.urgency?.toUpperCase()}
                </Text>
              </View>
              <View style={styles.intentItem}>
                <Text style={styles.intentKey}>Budget</Text>
                <Text style={styles.intentVal}>{response.intent.priceSensitivity?.toUpperCase()}</Text>
              </View>
              <View style={styles.intentItem}>
                <Text style={styles.intentKey}>Confidence</Text>
                <Text style={[styles.intentVal, { color: C.green }]}>{Math.round((response.intent.confidence || 0) * 100)}%</Text>
              </View>
            </View>
            {response.booking && (
              <View style={styles.bookingConfirmBanner}>
                <Ionicons name="calendar-check" size={16} color={C.green} />
                <Text style={styles.bookingConfirmText}>
                  Booking {response.booking.bookingId} — {response.booking.status.toUpperCase()}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ── Recommended Provider ── */}
        {response?.status === 'success' && response.recommendedProvider && (
          <>
            <Text style={styles.sectionTitle}>🏆 Best Match</Text>
            <ProviderCard
              provider={response.recommendedProvider}
              quote={response.quote}
              onBook={handleConfirmBooking}
              onCancel={handleSimulateCancel}
            />
          </>
        )}

        {/* ── Alternate Providers ── */}
        {response?.status === 'success' && response.alternateProviders?.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>📋 Alternatives</Text>
            {response.alternateProviders.map((p: any, i: number) => (
              <ProviderCard key={p.id} provider={p} quote={null} onBook={() => {}} onCancel={() => {}} isAlternate />
            ))}
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 18, paddingTop: 55, paddingBottom: 20 },

  // Hero
  heroHeader: { marginBottom: 28 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  logoIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.accentDim, justifyContent: 'center', alignItems: 'center' },
  logoTitle: { fontSize: 22, fontWeight: '800', color: C.text, letterSpacing: 0.5 },
  logoSub: { fontSize: 12, color: C.textDim, letterSpacing: 1 },
  tagline: { fontSize: 26, fontWeight: '700', color: C.accent, textAlign: 'center', marginBottom: 4 },
  taglineSub: { fontSize: 14, color: C.textDim, textAlign: 'center', fontStyle: 'italic' },

  // Input
  inputSection: { marginBottom: 18 },
  inputLabel: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 4 },
  inputHint: { fontSize: 12, color: C.textDim, marginBottom: 10 },
  inputContainer: { borderWidth: 1.5, borderColor: C.border, borderRadius: 14, backgroundColor: C.surface, overflow: 'hidden' },
  input: { padding: 16, color: C.text, fontSize: 15, lineHeight: 22, minHeight: 90 },
  exampleChip: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8, alignSelf: 'flex-start', backgroundColor: '#2A1E08', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  exampleChipText: { color: C.amber, fontSize: 12, fontWeight: '600' },

  // CTA
  ctaBtn: { backgroundColor: C.accent, borderRadius: 14, paddingVertical: 16, marginBottom: 14, shadowColor: C.accent, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 8 },
  ctaBtnDisabled: { opacity: 0.7 },
  ctaBtnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  ctaBtnText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },

  // Pipeline
  pipelineBox: { backgroundColor: C.surface, borderRadius: 12, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: C.border },
  pipelineStep: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  pipelineText: { color: C.textDim, fontSize: 13 },

  // Alert cards
  alertCard: { backgroundColor: C.surface, borderRadius: 14, padding: 18, marginBottom: 16, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.border },
  alertTitle: { fontSize: 16, fontWeight: '700', color: C.text },
  alertText: { fontSize: 14, color: C.textDim, textAlign: 'center' },

  // Intent Card
  intentCard: { backgroundColor: C.surface, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: C.border },
  intentHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  intentTitle: { flex: 1, fontSize: 14, fontWeight: '700', color: C.text },
  intentGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  intentItem: { width: (width - 80) / 3, backgroundColor: C.card, borderRadius: 10, padding: 10 },
  intentKey: { fontSize: 10, color: C.textDim, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3 },
  intentVal: { fontSize: 13, color: C.text, fontWeight: '700' },
  bookingConfirmBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, backgroundColor: '#1B3B1C', borderRadius: 8, padding: 10 },
  bookingConfirmText: { color: C.green, fontSize: 13, fontWeight: '600', flex: 1 },

  // Section title
  sectionTitle: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 10, marginTop: 4 },

  // Provider Card
  providerCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.border },
  providerCardAlt: { backgroundColor: C.surface, opacity: 0.85 },
  providerHeader: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  providerAvatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: C.accentDim, justifyContent: 'center', alignItems: 'center' },
  providerAvatarText: { color: C.accent, fontSize: 16, fontWeight: '800' },
  providerInfo: { flex: 1, gap: 3 },
  providerName: { fontSize: 16, fontWeight: '800', color: C.text },
  distanceBadge: { fontSize: 12, color: C.textDim, fontWeight: '600' },
  providerMeta: { flexDirection: 'row', gap: 14, marginBottom: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.border },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: C.textDim },

  // Quote
  quoteBox: { backgroundColor: '#0A1620', borderRadius: 12, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: C.accentDim },
  quoteTitle: { fontSize: 13, fontWeight: '700', color: C.accent, marginBottom: 10 },
  quoteRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  quoteLabel: { fontSize: 13, color: C.textDim },
  quoteValue: { fontSize: 13, color: C.text, fontWeight: '600' },
  quoteTotalRow: { borderTopWidth: 1, borderTopColor: C.border, paddingTop: 8, marginTop: 4 },
  quoteTotalLabel: { fontSize: 15, color: C.text, fontWeight: '800' },
  quoteTotalValue: { fontSize: 17, color: C.amber, fontWeight: '800' },

  // Action buttons
  actionRow: { gap: 8 },
  bookBtn: { backgroundColor: C.green, borderRadius: 12, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  bookBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  cancelBtn: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.amber, borderRadius: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  cancelBtnText: { color: C.amber, fontSize: 14, fontWeight: '700' },
  altTag: { color: C.textFaint, fontSize: 12, fontStyle: 'italic', textAlign: 'right', marginTop: 4 },
});