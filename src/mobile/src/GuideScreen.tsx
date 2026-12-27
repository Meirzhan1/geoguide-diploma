import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ActionButton } from './ActionButton';
import { Icon } from './Icon';
import { PILOT_PLACES } from './places';
import { colors, radius, space, touchTarget, type } from './theme';
import { useGuide, type ChatMessage } from './useGuide';

const SUGGESTIONS = ['History of this place', 'Where is it?', 'What is special here?'];

function host(url: string) {
  return url.replace(/^https?:\/\//, '').split('/')[0].replace(/^www\./, '');
}

function Bubble({ message }: { message: ChatMessage }) {
  if (message.role === 'user') {
    return (
      <View style={[styles.bubble, styles.user]}>
        <Text style={styles.userText}>{message.text}</Text>
      </View>
    );
  }
  if (message.kind === 'refusal') {
    return (
      <View style={[styles.bubble, styles.assistant, styles.refusal]}>
        <View style={styles.row}>
          <Icon name="alert-circle-outline" size={18} color={colors.highlight} />
          <Text style={[styles.body, styles.shrink]}>
            I could not find this in the verified sources, so I will not guess.
          </Text>
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.bubble, styles.assistant]}>
      <Text style={styles.body}>{message.text}</Text>
      <Pressable
        accessibilityRole="link"
        onPress={() => Linking.openURL(message.sourceUrl).catch(() => undefined)}
        style={({ pressed }) => [styles.source, pressed && styles.pressed]}
      >
        <Icon name="shield-checkmark" size={14} color={colors.success} />
        <Text style={styles.sourceText}>{`Source: ${host(message.sourceUrl)}`}</Text>
        <Icon name="open-outline" size={14} color={colors.accent} />
      </Pressable>
    </View>
  );
}

export function GuideScreen({ apiUrl }: { apiUrl: string }) {
  const guide = useGuide(apiUrl);
  const [draft, setDraft] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const place = PILOT_PLACES.find((item) => item.id === guide.placeId) ?? PILOT_PLACES[0];

  useEffect(() => {
    scroll.current?.scrollToEnd({ animated: true });
  }, [guide.messages, guide.status]);

  const submit = (text: string) => {
    guide.ask(text);
    setDraft('');
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior="height"
      // App adds the status bar height above this screen.
      keyboardVerticalOffset={StatusBar.currentHeight ?? 0}
    >
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Icon name="sparkles" size={22} color={colors.onAccent} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} accessibilityRole="header">AI guide</Text>
          <View style={styles.row}>
            <Icon name="shield-checkmark" size={14} color={colors.success} />
            <Text style={styles.caption}>Answers only from verified sources</Text>
          </View>
        </View>
      </View>

      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        style={styles.chipRow}
        contentContainerStyle={styles.places}
      >
        {PILOT_PLACES.map((item) => {
          const selected = item.id === guide.placeId;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => guide.choosePlace(item.id)}
              style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{item.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={styles.messages}>
        {guide.messages.length === 0 && (
          <View style={[styles.bubble, styles.assistant]}>
            <Text style={styles.body}>
              {`Ask me about ${place.name}. I answer only from verified passages and show the source of every answer.`}
            </Text>
          </View>
        )}
        {guide.messages.map((message) => (
          <Bubble key={message.id} message={message} />
        ))}
        {guide.status === 'thinking' && (
          <View style={styles.row} accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.accent} />
            <Text style={styles.caption}>Checking verified sources</Text>
          </View>
        )}
        {guide.status === 'error' && (
          <View style={styles.error} accessibilityLiveRegion="polite">
            <Text style={styles.errorText}>
              Could not reach the GeoGuide server. Check the connection and try again.
            </Text>
            <ActionButton label="Retry" icon="refresh" kind="danger" onPress={guide.retry} />
          </View>
        )}
      </ScrollView>

      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        style={styles.chipRow}
        contentContainerStyle={styles.suggestions}
      >
        {SUGGESTIONS.map((text) => (
          <Pressable
            key={text}
            accessibilityRole="button"
            onPress={() => submit(text)}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
          >
            <Text style={styles.chipText}>{text}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.composer}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={() => submit(draft)}
          placeholder={`Ask about ${place.name}`}
          placeholderTextColor={colors.subtle}
          returnKeyType="send"
          maxLength={500}
          style={styles.input}
          accessibilityLabel="Question for the guide"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send question"
          onPress={() => submit(draft)}
          style={({ pressed }) => [styles.send, pressed && styles.pressed]}
        >
          <Icon name="send" size={20} color={colors.onAccent} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  row: { alignItems: 'center', flexDirection: 'row', gap: space.sm },
  header: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: space.md,
    padding: space.lg,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  title: { ...type.headline, color: colors.text },
  caption: { ...type.caption, color: colors.muted },
  // A horizontal ScrollView grows by default and would stretch the chips over the screen.
  chipRow: { flexGrow: 0, flexShrink: 0 },
  places: { gap: space.sm, padding: space.md },
  suggestions: { gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm },
  chip: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: touchTarget,
    paddingHorizontal: space.lg,
  },
  chipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { ...type.label, color: colors.text },
  chipTextSelected: { color: colors.onAccent },
  messages: { gap: space.md, padding: space.lg },
  bubble: { borderRadius: radius.lg, maxWidth: '88%', padding: space.lg },
  user: { alignSelf: 'flex-end', backgroundColor: colors.accent, borderTopRightRadius: space.xs },
  userText: { ...type.body, color: colors.onAccent },
  assistant: {
    alignSelf: 'flex-start',
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderTopLeftRadius: space.xs,
    borderWidth: 1,
  },
  refusal: { backgroundColor: colors.highlightSoft, borderColor: colors.highlightSoft },
  body: { ...type.body, color: colors.text },
  source: { alignItems: 'center', flexDirection: 'row', gap: space.xs, minHeight: touchTarget, marginTop: space.xs },
  sourceText: { ...type.label, color: colors.accent },
  error: { backgroundColor: colors.errorSurface, borderRadius: radius.md, gap: space.md, padding: space.lg },
  errorText: { ...type.body, color: colors.errorText },
  composer: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: space.sm,
    padding: space.md,
  },
  input: {
    ...type.body,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    color: colors.text,
    flex: 1,
    minHeight: 48,
    paddingHorizontal: space.lg,
  },
  send: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  pressed: { opacity: 0.85 },
});
