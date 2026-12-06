import { Button } from "@squonkstack/ui/button";
import { Card } from "@squonkstack/ui/card";
import { Heading } from "@squonkstack/ui/heading";
import { Text } from "@squonkstack/ui/text";
import { TextField } from "@squonkstack/ui/text-field";
import { SquonkThemeProvider } from "@squonkstack/ui/theme-provider";
import { VStack } from "@squonkstack/ui/vstack";
import "@squonkstack/ui/fonts.css";
import "@squonkstack/ui/styles.css";

export function App() {
  return (
    <SquonkThemeProvider mode="light" withGlobalStyles>
      <main style={{ maxWidth: 420, margin: "48px auto" }}>
        <Card>
          <VStack gap="md">
            <Heading level={1}>Welcome</Heading>
            <Text tone="secondary">
              A Squonk UI starter. Edit this screen and it updates.
            </Text>
            <TextField label="Workspace name" />
            <div>
              <Button variant="primary">Continue</Button>
            </div>
          </VStack>
        </Card>
      </main>
    </SquonkThemeProvider>
  );
}
