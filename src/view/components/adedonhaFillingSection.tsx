import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { AdedonhaRoom } from '@/model/entities/multiplayerSession';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ExpressiveTextField } from '@/view/components/expressiveTextField';
import { ExpressiveTimer } from '@/view/components/expressiveTimer';
import { useTheme, type AppTokens } from '@/view/theme';

export type AdedonhaFillingSectionProps = {
  room: AdedonhaRoom;
  answers: Record<string, string>;
  fieldErrors: Record<string, string | null>;
  canTriggerAdedonha: boolean;
  secondsRemaining: number;
  isCurrentPlayerHost: boolean;
  pendingAction?: string | null;
  onChangeAnswer: (columnName: string, value: string) => void;
  onTriggerAdedonha: () => Promise<void>;
  onFinalizeStopNow: () => Promise<void>;
  onTimeOut: () => Promise<void>;
};

export const AdedonhaFillingSection = ({
  room,
  answers,
  fieldErrors,
  canTriggerAdedonha,
  secondsRemaining,
  isCurrentPlayerHost,
  pendingAction = null,
  onChangeAnswer,
  onTriggerAdedonha,
  onFinalizeStopNow,
  onTimeOut,
}: AdedonhaFillingSectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const isStopCountdown = room.phase === 'stop_countdown';
  const isTriggeringStop = pendingAction === 'stop';
  const isFinalizingStop = pendingAction === 'finalize_stop';

  if (isStopCountdown) {
    return (
      <View style={styles.container}>
        <View
          style={styles.stopAlertBanner}
          accessibilityLiveRegion="assertive"
        >
          <View style={styles.stopAlertLeft}>
            <MaterialCommunityIcons
              name="alert"
              size={activeTokens.semantic.icon.md}
              color={activeTokens.component.banner.error.text}
            />
            <View style={styles.stopAlertTextWrap}>
              <Text allowFontScaling style={styles.stopAlertTitle}>
                {`${room.stopTriggeredBy ?? 'Um jogador'} pediu ADEDONHA!`}
              </Text>
              <Text allowFontScaling style={styles.stopAlertSub}>
                {`Enviando respostas em ${secondsRemaining}s...`}
              </Text>
            </View>
          </View>
          <ExpressiveTimer secondsRemaining={secondsRemaining} />
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text allowFontScaling style={styles.summaryTitle}>
              {`Suas Respostas (${room.currentLetter ?? '?'})`}
            </Text>
            <ExpressiveTag label="Enviado" icon="check" tone="success" />
          </View>

          <View style={styles.sentList}>
            {room.config.columns.map((columnName) => {
              const value = (answers[columnName] ?? '').trim();
              return (
                <View key={columnName} style={styles.sentRow}>
                  <Text
                    allowFontScaling
                    numberOfLines={1}
                    style={styles.sentCol}
                  >
                    {columnName}
                  </Text>
                  <Text
                    allowFontScaling
                    numberOfLines={1}
                    style={styles.sentVal}
                  >
                    {value || '(Em branco)'}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {isCurrentPlayerHost && (
          <ExpressiveButton
            label={
              isFinalizingStop
                ? 'Abrindo apuração...'
                : 'Ir para Apuração Agora'
            }
            variant="primaryJumbo"
            icon="scale-balance"
            disabled={isFinalizingStop}
            onPress={() => {
              void onFinalizeStopNow();
            }}
          />
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.roundHeader}>
        <View
          style={styles.heroLetterBadge}
          accessibilityLiveRegion="polite"
          accessibilityLabel={`Letra sorteada: ${room.currentLetter}`}
        >
          <Text
            allowFontScaling
            maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
            style={styles.heroLetterCaption}
          >
            LETRA
          </Text>
          <Text
            allowFontScaling
            maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
            style={styles.heroLetterText}
          >
            {room.currentLetter ?? '?'}
          </Text>
        </View>
        <ExpressiveTimer secondsRemaining={secondsRemaining} />
      </View>

      <View style={styles.fieldsList}>
        {room.config.columns.map((columnName) => (
          <ExpressiveTextField
            key={columnName}
            label={columnName}
            value={answers[columnName] ?? ''}
            placeholder={`Começa com ${room.currentLetter ?? ''}...`}
            helperText={`Digite uma resposta iniciada por ${room.currentLetter ?? ''}`}
            errorText={fieldErrors[columnName] ?? undefined}
            icon="pencil-outline"
            maxLength={40}
            onChangeText={(text) => onChangeAnswer(columnName, text)}
          />
        ))}
      </View>

      <View style={styles.actionsContainer}>
        <ExpressiveButton
          label={
            isTriggeringStop
              ? 'Enviando respostas...'
              : 'ADEDONHA! (Parar Rodada)'
          }
          variant="primaryJumbo"
          icon="hand-back-right"
          disabled={!canTriggerAdedonha || isTriggeringStop}
          onPress={() => {
            void onTriggerAdedonha();
          }}
        />

        {isCurrentPlayerHost && (
          <ExpressiveButton
            label="Encerrar Tempo da Rodada"
            variant="outlined"
            icon="timer-off-outline"
            onPress={() => {
              void onTimeOut();
            }}
          />
        )}
      </View>
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation } =
    activeTokens.semantic;
  const { banner, card } = activeTokens.component;
  return StyleSheet.create({
    container: {
      gap: space.md,
    },
    roundHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: space.md,
    },
    heroLetterBadge: {
      flexDirection: 'row',
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      borderRadius: radius.lg,
      backgroundColor: color.action,
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.sm,
      elevation: elevation.card,
    },
    heroLetterCaption: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      lineHeight: font.caption.lineHeight,
      fontWeight: font.caption.weight,
      color: color.onAction,
    },
    heroLetterText: {
      fontFamily: font.display.family,
      fontSize: font.display.size,
      lineHeight: font.display.lineHeight,
      fontWeight: font.display.weight,
      color: color.onAction,
    },
    stopAlertBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
      padding: space.md,
      borderRadius: banner.radius,
      borderWidth: border.thin,
      borderColor: banner.error.border,
      backgroundColor: banner.error.bg,
      flexWrap: 'wrap',
    },
    stopAlertLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      flex: 1,
    },
    stopAlertTextWrap: {
      flex: 1,
      gap: space.xs,
    },
    stopAlertTitle: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: banner.error.text,
    },
    stopAlertSub: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: banner.error.text,
    },
    summaryCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      gap: space.sm,
      elevation: elevation.card,
    },
    summaryHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
    },
    summaryTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
    },
    sentList: {
      gap: space.sm,
    },
    sentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
      backgroundColor: color.surface,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: radius.md,
      paddingHorizontal: space.sm,
      paddingVertical: space.sm,
    },
    sentCol: {
      flex: 1,
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onSurfaceMuted,
    },
    sentVal: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: color.onSurface,
    },
    fieldsList: {
      gap: space.md,
    },
    actionsContainer: {
      gap: space.sm,
      paddingTop: space.xs,
    },
  });
};
