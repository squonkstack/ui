import { SquonkThemeProvider } from "../theme/theme-provider";
import { Accordion } from "./functional/accordion/accordion";
import { Alert } from "./functional/alert/alert";
import { Button } from "./functional/button/button";
import { Checkbox } from "./functional/checkbox/checkbox";
import { DropdownMenu } from "./functional/dropdown-menu/dropdown-menu";
import { IconButton } from "./functional/icon-button/icon-button";
import { NavListHarness } from "./functional/nav-list/nav-list.harness";
import { NumberField } from "./functional/number-field/number-field";
import { Pagination } from "./functional/pagination/pagination";
import { Select } from "./functional/select/select";
import { Switch } from "./functional/switch/switch";
import { Tabs } from "./functional/tabs/tabs";
import { TextField } from "./functional/text-field/text-field";
import { MoreIcon, SettingsIcon } from "./functional-primitive/icon/icon";
import { VStack } from "./layout-primitive/vstack/vstack";
import { Presentation, type Register } from "./style/presentation/presentation";

/** One of each control people press, in one register. `off` turns the theme's touch sizes off. */
export function TouchTargetsHarness({ register = "default", off = false }: { register?: Register; off?: boolean }) {
  return (
    <SquonkThemeProvider roleBindings={off ? { "roles.size.touchTarget": "0px", "roles.size.touchRow": "0px", "roles.type.touchFine": "0px", "roles.type.touchField": "0px" } : undefined}>
      <div style={{ width: 340, padding: 24 }}>
        <Presentation register={register}>
          <VStack gap="lg">
            <Button>Save</Button>
            <IconButton icon={<SettingsIcon />} label="Settings" />
            <TextField label="Email" helperText="Where we write to you." />
            <Select label="Chapter" options={[{ value: "a", label: "Auckland" }, { value: "o", label: "Otago" }]} />
            <NumberField label="Hours" />
            <Checkbox label="Send me a copy" helperText="By email." />
            <Checkbox aria-label="Select all" />
            <Switch label="Notifications" />
            <Tabs listLabel="Sections" items={[{ value: "one", label: "A", content: "One" }, { value: "two", label: "B", content: "Two" }]} />
            <Pagination count={50} page={2} onPageChange={() => {}} />
            <Accordion items={[{ value: "help", title: "Help", content: "Some help" }]} />
            <Alert tone="info" onDismiss={() => {}}>Saved.</Alert>
            <DropdownMenu trigger={<MoreIcon />} triggerLabel="Row actions" items={[{ key: "edit", label: "Edit", onSelect: () => {} }]} />
            <NavListHarness />
          </VStack>
        </Presentation>
      </div>
    </SquonkThemeProvider>
  );
}
