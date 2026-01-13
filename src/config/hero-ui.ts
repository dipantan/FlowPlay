import { HeroUINativeConfig } from "heroui-native";

const config: HeroUINativeConfig = {
    // Global text configuration
    textProps: {
        minimumFontScale: 0.5,
        maxFontSizeMultiplier: 1.5,
        allowFontScaling: true,
        adjustsFontSizeToFit: false,
    },
    // Global animation configuration
    animation: 'disable-all', // Optional: disable all animations
    // Global toast configuration
    toast: {
        defaultProps: {
            variant: 'default',
            placement: 'top',
        },
        insets: {
            top: 0,
            bottom: 6,
            left: 12,
            right: 12,
        },
        maxVisibleToasts: 3,
    },
};

export default config;
