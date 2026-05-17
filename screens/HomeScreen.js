import { useState } from "react";
import { ScrollView } from "react-native";
import { Button, Card, Text, TextInput } from "react-native-paper";

export default function HomeScreen() {
  const [userInput, setUserInput] = useState("");
  const [intentData, setIntentData] = useState(null);

  const extractIntent = () => {
    const text = userInput.toLowerCase();

    let service = "";
    let location = "";
    let time = "";

    // Service Detection
    if (text.includes("electrician")) {
      service = "electrician";
    } else if (text.includes("plumber")) {
      service = "plumber";
    } else if (
      text.includes("ac") ||
      text.includes("technician")
    ) {
      service = "ac technician";
    }

    // Location Detection
    if (text.includes("dha")) {
      location = "DHA";
    } else if (text.includes("gulshan")) {
      location = "Gulshan";
    } else if (text.includes("clifton")) {
      location = "Clifton";
    }

    // Time Detection
    if (
      text.includes("kal") ||
      text.includes("tomorrow")
    ) {
      time = "Tomorrow";
    }

    if (
      text.includes("subah") ||
      text.includes("morning")
    ) {
      time += " Morning";
    }

    setIntentData({
      service,
      location,
      time,
    });
  };

  return (
    <ScrollView style={{ padding: 20, marginTop: 50 }}>
      <Text variant="headlineMedium">
        Antigravity Service Agent
      </Text>

      <TextInput
        label="Enter Service Request"
        value={userInput}
        onChangeText={setUserInput}
        mode="outlined"
        style={{ marginTop: 20 }}
      />

      <Button
        mode="contained"
        onPress={extractIntent}
        style={{ marginTop: 20 }}
      >
        Analyze Request
      </Button>

      {intentData && (
        <Card style={{ marginTop: 30 }}>
          <Card.Content>
            <Text variant="titleLarge">
              Intent Extraction
            </Text>

            <Text>
              Service: {intentData.service}
            </Text>

            <Text>
              Location: {intentData.location}
            </Text>

            <Text>
              Time: {intentData.time}
            </Text>
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
}