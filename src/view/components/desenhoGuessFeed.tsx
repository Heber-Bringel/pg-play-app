import React, { useEffect, useMemo, useRef } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { DesenhoGuess } from '@/model/entities/multiplayerSession';
import { useTheme, type AppTokens } from '@/view/theme';

export type DesenhoGuessFeedItem = DesenhoGuess & {
  isClose?: boolean;
};

export type DesenhoGuessFeedProps = {
  guesses: DesenhoGuessFeedItem[];
  currentPlayerId: string | null;
  reduceMotion?: boolean;
};

export const DesenhoGuessFeed = ({
  guesses,
  currentPlayerId,
  reduceMotion = false,
}: DesenhoGuessFeedProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const listRef = useRef<FlatList<DesenhoGuessFeedItem> | null>(null);

  useEffect(() => {
    if (guesses.length === 0) {
      return;
    }
    listRef.current?.scrollToEnd({ animated: !reduceMotion });
  }, [guesses.length, reduceMotion]);

  const renderItem = ({
    item,
    index,
  }: ListRenderItemInfo<DesenhoGuessFeedItem>) => {
    const isOwn = currentPlayerId !== null && item.playerId === currentPlayerId;
    const isLast = index === guesses.length - 1;
    const isCorrect = item.isCorrect;
    const isClose = !isCorrect && item.isClose === true;

    const variantStyle = isCorrect
      ? styles.bubbleSuccess
      : isClose
        ? styles.bubbleWarning
        : isOwn
          ? styles.bubbleOwn
          : styles.bubbleCommon;

    const textStyle = isCorrect
      ? styles.textSuccess
      : isClose
        ? styles.textWarning
        : isOwn
          ? styles.textOwn
          : styles.textCommon;

    const iconName = isCorrect
      ? 'check-circle'
      : isClose
        ? 'fire'
        : null;

    const iconColor = isCorrect
      ? activeTokens.component.guessFeed.bubble.successText
      : activeTokens.component.guessFeed.bubble.warningText;

    const messageText = isCorrect
      ? `${item.playerNickname} acertou! (+${item.pointsAwarded} pts)`
      : isClose
        ? isOwn
          ? 'É quase isso! Continue tentando!'
          : `${item.playerNickname} chegou muito perto!`
        : item.text;

    return (
      <View
        testID={`desenho-guess-row-${item.id}`}
        style={[styles.row, isOwn ? styles.rowOwn : styles.rowOther]}
        accessibilityLiveRegion={isLast ? 'polite' : undefined}
      >
        <View
          testID={`desenho-guess-bubble-${item.id}`}
          style={[styles.bubble, variantStyle]}
        >
          {!isOwn && !isCorrect && !isClose && (
            <Text allowFontScaling style={styles.authorCommon}>
              {item.playerNickname}
            </Text>
          )}
          <View style={styles.messageRow}>
            {iconName && (
              <MaterialCommunityIcons
                name={iconName}
                size={activeTokens.semantic.icon.sm}
                color={iconColor}
              />
            )}
            <Text allowFontScaling style={[styles.messageText, textStyle]}>
              {messageText}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View testID="desenho-guess-feed" style={styles.container}>
      <Text allowFontScaling style={styles.headerTitle}>
        Palpites da Sala
      </Text>
      <FlatList
        ref={listRef}
        testID="desenho-guess-feed-list"
        data={guesses}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text
            testID="desenho-guess-feed-empty"
            allowFontScaling
            style={styles.emptyText}
          >
            Nenhum palpite ainda. Seja o primeiro!
          </Text>
        }
      />
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, space, border } = activeTokens.semantic;
  const { guessFeed } = activeTokens.component;

  return StyleSheet.create({
    container: {
      backgroundColor: guessFeed.bg,
      borderColor: guessFeed.border,
      borderWidth: border.thin,
      borderRadius: guessFeed.radius,
      padding: guessFeed.padding,
      gap: guessFeed.gap,
    },
    headerTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
      paddingHorizontal: space.xs,
    },
    list: {
      maxHeight: guessFeed.maxHeight,
    },
    listContent: {
      gap: guessFeed.gap,
      paddingHorizontal: space.xs,
      paddingBottom: space.xs,
    },
    emptyText: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
      paddingVertical: space.sm,
    },
    row: {
      width: '100%',
      flexDirection: 'row',
    },
    rowOwn: {
      justifyContent: 'flex-end',
    },
    rowOther: {
      justifyContent: 'flex-start',
    },
    bubble: {
      maxWidth: '85%',
      borderRadius: guessFeed.bubble.radius,
      borderWidth: border.thin,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      gap: space.xs,
    },
    bubbleCommon: {
      backgroundColor: guessFeed.bubble.commonBg,
      borderColor: guessFeed.bubble.commonBorder,
    },
    bubbleOwn: {
      backgroundColor: guessFeed.bubble.ownBg,
      borderColor: guessFeed.bubble.ownBorder,
    },
    bubbleSuccess: {
      backgroundColor: guessFeed.bubble.successBg,
      borderColor: guessFeed.bubble.successBorder,
    },
    bubbleWarning: {
      backgroundColor: guessFeed.bubble.warningBg,
      borderColor: guessFeed.bubble.warningBorder,
    },
    authorCommon: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: guessFeed.bubble.commonAuthor,
    },
    messageRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
    },
    messageText: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      flexShrink: 1,
    },
    textCommon: {
      color: guessFeed.bubble.commonText,
    },
    textOwn: {
      color: guessFeed.bubble.ownText,
    },
    textSuccess: {
      color: guessFeed.bubble.successText,
      fontFamily: font.label.family,
      fontWeight: font.label.weight,
    },
    textWarning: {
      color: guessFeed.bubble.warningText,
      fontFamily: font.label.family,
      fontWeight: font.label.weight,
    },
  });
};
