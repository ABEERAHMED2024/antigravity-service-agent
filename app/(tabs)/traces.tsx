import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Animated, Alert,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { getTraces, subscribeToTraces } from '@/services/traceStore';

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
  purple:    '#CE93D8',
  text:      '#E8F4FD',
  textDim:   '#7BA7C7',
  textFaint: '#3A6080',
};

// Trace action → color mapping (Antigravity agent color-coding)
const TRACE_STYLE: Record<string, { color: string; bg: string; icon: string; label: string }> = {
  'Observation':    { color: C.accent,  bg: '#0A1E30', icon: 'eye',             label: 'OBSERVE' },
  'Agent:Intent':   { color: C.purple,  bg: '#1E0A2E', icon: 'brain',            label: 'INTENT AGENT' },
  'Agent:Matching': { color: C.amber,   bg: '#2E1E0A', icon: 'git-network',       label: 'MATCH AGENT' },
  'Agent:Booking':  { color: C.green,   bg: '#0A1E0E', icon: 'calendar',          label: 'BOOKING AGENT' },
  'Decision':       { color: '#A5D6A7', bg: '#0E1E0A', icon: 'checkmark-done',    label: 'DECISION' },
  'Outcome':        { color: C.amber,   bg: '#2E1E0A', icon: 'flag',              label: 'OUTCOME' },
  'Fallback':       { color: C.red,     bg: '#2E0A0A', icon: 'warning',           label: 'FALLBACK' },
  'Error':          { color: '#FF5252', bg: '#3E0A0A', icon: 'bug',              label: 'ERROR' },
};

function getTraceStyle(action: string) {
  return TRACE_STYLE[action] || { color: C.textDim, bg: C.surface, icon: 'information-circle', label: action.toUpperCase() };
}


function TraceCard({ trace, index }: { trace: any; index: number }) {
  const [expanded, setExpanded] = useState(index < 3);
  const ts = getTraceStyle(trace.action);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      delay: index * 60,
      useNativeDriver: true,
    }).start();
  }, []);

  const detailsStr = JSON.stringify(trace.details, null, 2);

  const copyDetails = () => {
    Clipboard.setStringAsync(detailsStr);
    Alert.alert('Copied', 'Trace details copied to clipboard.');
  };

  return (
    <Animated.View style={[styles.traceCard, { borderLeftColor: ts.color, backgroundColor: ts.bg, opacity: fadeAnim }]}>
      <TouchableOpacity style={styles.traceHeader} onPress={() => setExpanded(!expanded)} activeOpacity={0.7}>
        <View style={[styles.traceIconBg, { backgroundColor: ts.color + '22' }]}>
          <Ionicons name={ts.icon as any} size={14} color={ts.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.traceAction, { color: ts.color }]}>{ts.label}</Text>
          {trace.details?.agent && (
            <Text style={styles.traceAgent}>{trace.details.agent}</Text>
          )}
        </View>
        <Text style={styles.traceTimestamp}>
          {new Date(trace.timestamp).toLocaleTimeString('en-PK', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 1 })}
        </Text>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={14}
          color={C.textFaint}
          style={{ marginLeft: 6 }}
        />
      </TouchableOpacity>

      {/* Action summary */}
      {trace.details?.action && (
        <Text style={styles.traceActionSummary}>→ {trace.details.action}</Text>
      )}

      {/* Expanded details */}
      {expanded && (
        <View style={styles.traceDetails}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Text style={styles.traceDetailsText} selectable>{detailsStr}</Text>
          </ScrollView>
          <TouchableOpacity style={styles.copyBtn} onPress={copyDetails}>
            <Ionicons name="copy-outline" size={12} color={C.textFaint} />
            <Text style={styles.copyBtnText}>Copy</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Step index */}
      <View style={styles.stepBadge}>
        <Text style={styles.stepBadgeText}>{index + 1}</Text>
      </View>
    </Animated.View>
  );
}

export default function TracesScreen() {
  const [traces, setTracesState] = useState<any[]>([]);
  const [filter, setFilter] = useState<string | null>(null);

  useFocusEffect(
    React.useCallback(() => {
      // Load current traces from store
      setTracesState(getTraces());
      // Subscribe to future updates
      const unsub = subscribeToTraces(() => setTracesState(getTraces()));
      return unsub;
    }, [])
  );

  const allActions = [...new Set(traces.map(t => t.action))];
  const filtered = filter ? traces.filter(t => t.action === filter) : traces;

  const agentCounts: Record<string, number> = {};
  traces.forEach(t => { agentCounts[t.action] = (agentCounts[t.action] || 0) + 1; });

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Ionicons name="git-network" size={18} color={C.accent} />
          </View>
          <View>
            <Text style={styles.headerTitle}>Agent Traces</Text>
            <Text style={styles.headerSub}>Antigravity Reasoning Log</Text>
          </View>
        </View>
        <View style={styles.traceCount}>
          <Text style={styles.traceCountText}>{traces.length} steps</Text>
        </View>
      </View>

      {traces.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="git-network-outline" size={64} color={C.textFaint} />
          <Text style={styles.emptyTitle}>No Traces Yet</Text>
          <Text style={styles.emptyText}>Submit a service request on the Request tab to see the Antigravity agent reasoning chain here.</Text>
          <View style={styles.agentLegend}>
            {Object.entries(TRACE_STYLE).slice(0, 5).map(([key, val]) => (
              <View key={key} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: val.color }]} />
                <Text style={styles.legendText}>{val.label}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <ScrollView style={styles.list} contentContainerStyle={{ padding: 14, paddingTop: 0 }} showsVerticalScrollIndicator={false}>

          {/* Agent Summary */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Pipeline Summary</Text>
            <View style={styles.summaryGrid}>
              {Object.entries(agentCounts).map(([action, count]) => {
                const ts = getTraceStyle(action);
                return (
                  <TouchableOpacity
                    key={action}
                    style={[styles.summaryItem, filter === action && { borderColor: ts.color }]}
                    onPress={() => setFilter(filter === action ? null : action)}
                  >
                    <Ionicons name={ts.icon as any} size={16} color={ts.color} />
                    <Text style={[styles.summaryLabel, { color: ts.color }]}>{ts.label}</Text>
                    <Text style={styles.summaryCount}>{count}×</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {filter && (
              <TouchableOpacity style={styles.clearFilter} onPress={() => setFilter(null)}>
                <Ionicons name="close" size={12} color={C.accent} />
                <Text style={styles.clearFilterText}>Clear filter</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Trace Cards */}
          {filtered.map((trace, i) => (
            <TraceCard key={i} trace={trace} index={i} />
          ))}
          <View style={{ height: 30 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 55, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: C.border },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerIcon: { width: 38, height: 38, borderRadius: 10, backgroundColor: C.accentDim, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', color: C.text },
  headerSub: { fontSize: 11, color: C.textDim, letterSpacing: 0.3 },
  traceCount: { backgroundColor: C.accentDim, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  traceCountText: { color: C.accent, fontSize: 13, fontWeight: '700' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 36, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: C.textDim },
  emptyText: { fontSize: 13, color: C.textFaint, textAlign: 'center', lineHeight: 20 },
  agentLegend: { width: '100%', gap: 8, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 12, color: C.textDim },

  list: { flex: 1 },

  summaryCard: { backgroundColor: C.surface, borderRadius: 14, padding: 14, marginBottom: 14, marginTop: 14, borderWidth: 1, borderColor: C.border },
  summaryTitle: { fontSize: 13, fontWeight: '700', color: C.textDim, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  summaryItem: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.card, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: C.border },
  summaryLabel: { fontSize: 11, fontWeight: '700' },
  summaryCount: { fontSize: 11, color: C.textFaint },
  clearFilter: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  clearFilterText: { color: C.accent, fontSize: 12 },

  traceCard: { borderRadius: 12, padding: 12, marginBottom: 8, borderLeftWidth: 3, borderWidth: 1, borderColor: C.border, position: 'relative' },
  traceHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  traceIconBg: { width: 28, height: 28, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  traceAction: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  traceAgent: { fontSize: 11, color: C.textFaint },
  traceTimestamp: { fontSize: 10, color: C.textFaint, fontFamily: 'monospace' },
  traceActionSummary: { fontSize: 12, color: C.textDim, marginTop: 5, marginLeft: 36, fontStyle: 'italic' },
  traceDetails: { marginTop: 8, marginLeft: 36 },
  traceDetailsText: { fontSize: 11, color: '#A0C4E0', fontFamily: 'monospace', lineHeight: 17 },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 5, alignSelf: 'flex-end' },
  copyBtnText: { fontSize: 11, color: C.textFaint },
  stepBadge: { position: 'absolute', top: 8, right: 8, width: 18, height: 18, borderRadius: 9, backgroundColor: C.textFaint + '33', justifyContent: 'center', alignItems: 'center' },
  stepBadgeText: { fontSize: 9, color: C.textFaint, fontWeight: '700' },
});
