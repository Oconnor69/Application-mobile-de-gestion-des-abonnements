import React from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  Dimensions,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../theme/colors';

interface FloatingActionButtonProps {
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  position?: 'bottom-right' | 'bottom-center';
}

const FAB: React.FC<FloatingActionButtonProps> = ({
  onPress,
  icon = 'add',
  position = 'bottom-right',
}) => {
  const positionStyles = position === 'bottom-right'
    ? styles.bottomRight
    : styles.bottomCenter;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.container, positionStyles]}
    >
      <LinearGradient
        colors={COLORS.gradients.purple}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <Ionicons
          name={icon}
          size={30}
          color="#FFF"
        />
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
    ...SHADOWS.xl,
  },
  bottomRight: {
    bottom: SPACING.xl,
    right: SPACING.xl,
  },
  bottomCenter: {
    bottom: SPACING.xl,
    left: '50%',
    marginLeft: -32,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default FAB;
