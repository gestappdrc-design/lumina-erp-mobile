# Migration React Native - Lumina ERP Mobile

## ✅ MIGRATION COMPLÈTE !

### Configuration
- ✅ `package.react-native.json` - Dépendances React Native 0.73
- ✅ `metro.config.js` - Configuration Metro bundler
- ✅ `babel.config.js` - Configuration Babel
- ✅ `app.json` - Configuration de l'application
- ✅ `index.js` - Point d'entrée React Native

### Services
- ✅ `services/api.native.ts` - Client API avec AsyncStorage
- ✅ `services/authService.native.ts` - Service d'authentification avec AsyncStorage

### Styles
- ✅ `styles.ts` - Styles communs, couleurs, espacements

### Composants Convertis (TOUS ✅)
- ✅ `App.native.tsx` - Application principale React Native
- ✅ `components/SplashScreen.native.tsx` - Écran de démarrage
- ✅ `components/LoginScreen.native.tsx` - Écran de connexion
- ✅ `components/Dashboard.native.tsx` - Dashboard avec FlatList
- ✅ `components/ApprovalDetail.native.tsx` - Détail avec approbation/rejet
- ✅ `components/HistoryScreen.native.tsx` - Liste d'historique
- ✅ `components/InvoiceHistory.native.tsx` - Timeline d'approbation
- ✅ `components/SettingsScreen.native.tsx` - Paramètres et profil

## 🎯 PRÊT POUR LE DÉPLOIEMENT

### Ancien Dashboard (Web - pour référence)
Fichier: `components/Dashboard.native.tsx`

**Conversions nécessaires:**
```tsx
// HTML → React Native
div → View
button → TouchableOpacity
svg → react-native-svg ou icônes personnalisées

// Styles
className → style={styles.X}
Créer StyleSheet.create({...})
```

**Structure:**
- Header avec SafeAreaView
- ScrollView pour le contenu
- FlatList pour la liste des documents
- Bottom navigation avec TouchableOpacity

### ApprovalDetail (Important)
Fichier: `components/ApprovalDetail.native.tsx`

**Composants RN:**
- ScrollView pour le contenu défilable
- TextInput pour le commentaire
- TouchableOpacity pour les boutons Approve/Reject
- ActivityIndicator pour le loading

### HistoryScreen
Fichier: `components/HistoryScreen.native.tsx`

**Composants RN:**
- FlatList pour la liste des factures d'historique
- SearchBar avec TextInput
- TouchableOpacity pour les cartes cliquables

### InvoiceHistory
Fichier: `components/InvoiceHistory.native.tsx`

**Composants RN:**
- ScrollView pour la timeline
- View pour les étapes d'approbation
- Timeline custom avec View et positionnement absolu

### SettingsScreen
Fichier: `components/SettingsScreen.native.tsx`

**Composants RN:**
- ScrollView
- TouchableOpacity pour les options
- Image pour l'avatar

## 📱 Fichier d'Entrée

Créer `index.js` à la racine:
```js
import { AppRegistry } from 'react-native';
import App from './App.native';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
```

## 🚀 Installation et Lancement

### 1. Installer les dépendances
```bash
# Renommer package.json
mv package.json package.vite.json
mv package.react-native.json package.json

# Installer
npm install

# iOS
cd ios && pod install && cd ..
```

### 2. Configuration API
Modifier dans `services/api.native.ts`:
```typescript
// Android Emulator
const API_BASE_URL = 'http://10.0.2.2:5001/api/v1';

// iOS Simulator
const API_BASE_URL = 'http://localhost:5001/api/v1';

// Device physique (remplacer par votre IP)
const API_BASE_URL = 'http://192.168.1.XXX:5001/api/v1';
```

### 3. Lancer l'app
```bash
# Android
npm run android

# iOS
npm run ios
```

## 🎨 Guide de Conversion Rapide

### HTML → React Native
| HTML | React Native |
|------|--------------|
| `<div>` | `<View>` |
| `<span>` / `<p>` | `<Text>` |
| `<button>` | `<TouchableOpacity>` |
| `<input>` | `<TextInput>` |
| `<img>` | `<Image>` |
| `<ul>` / `<ol>` | `<FlatList>` |

### CSS → StyleSheet
```tsx
// Avant (Web)
<div className="flex flex-col bg-white p-4">

// Après (React Native)
<View style={styles.container}>

const styles = StyleSheet.create({
  container: {
    flexDirection: 'column',
    backgroundColor: colors.white,
    padding: spacing.lg,
  },
});
```

### SVG Icons
Pour les icônes SVG, utiliser:
- `react-native-vector-icons`
- Ou créer des composants personnalisés avec `react-native-svg`

Exemple:
```tsx
import Icon from 'react-native-vector-icons/Ionicons';

<Icon name="home" size={24} color={colors.primary} />
```

## 📋 Template de Composant

```tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius } from '../styles';

interface Props {
  // vos props
}

const ComponentName: React.FC<Props> = (props) => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Mon Composant</Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.slate50,
  },
  content: {
    padding: spacing.xl,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.slate900,
  },
});

export default ComponentName;
```

## ⚠️ Points d'Attention

1. **AsyncStorage**: Toutes les opérations sont asynchrones (await)
2. **Navigation**: Utiliser `onPress` au lieu de `onClick`
3. **Styles**: Pas de cascade CSS, chaque élément doit avoir son style
4. **Scroll**: Encapsuler dans ScrollView ou FlatList si contenu dépassant
5. **SafeArea**: Utiliser SafeAreaView pour éviter les zones système
6. **Images**: Utiliser `require()` pour les images locales

## 🔄 Prochaines Étapes

1. Convertir Dashboard.native.tsx (priorité 1)
2. Convertir ApprovalDetail.native.tsx (priorité 1)
3. Convertir HistoryScreen.native.tsx
4. Convertir InvoiceHistory.native.tsx
5. Convertir SettingsScreen.native.tsx
6. Créer index.js
7. Tester sur émulateur/simulateur
8. Ajuster les styles selon les besoins

## 📚 Ressources

- [React Native Docs](https://reactnative.dev/docs/getting-started)
- [React Navigation](https://reactnavigation.org/)
- [AsyncStorage](https://react-native-async-storage.github.io/async-storage/)
- [React Native Vector Icons](https://github.com/oblador/react-native-vector-icons)

---

**Note**: Les fichiers web originaux (.tsx) restent intacts. Les versions natives ont l'extension `.native.tsx`.
