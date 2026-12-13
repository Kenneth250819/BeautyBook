import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.brand}>BeautyBook</Text>

        <Text style={styles.title}>Tu belleza, a tu tiempo.</Text>

        <Text style={styles.subtitle}>
          Descubre nuestros servicios y reserva tu próxima cita.
        </Text>

        <Pressable
          style={styles.button}
          onPress={() => router.push("/explore")}
        >
          <Text style={styles.buttonText}>Ver servicios</Text>
        </Pressable>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Bienvenida a BeautyBook</Text>
          <Text style={styles.cardText}>
            Encuentra el servicio ideal para ti y reserva tu espacio de manera
            fácil y rápida.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF8FA",
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
  },
  brand: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#C45B83",
    marginBottom: 35,
  },
  title: {
    fontSize: 34,
    fontWeight: "bold",
    color: "#30232A",
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    color: "#75656D",
    marginBottom: 28,
  },
  button: {
    backgroundColor: "#C45B83",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 16,
    marginTop: 30,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#30232A",
    marginBottom: 10,
  },
  cardText: {
    fontSize: 14,
    lineHeight: 22,
    color: "#75656D",
  },
});
