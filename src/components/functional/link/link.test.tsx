import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import { Text } from "../../functional-primitive/text/text";
import { Alert } from "../alert/alert";
import { Link } from "./link";

test("Default render of the Link component", { tag: "@visual" }, async ({ mount }) => {
  const component = await mount(<Link href="#">Documentation</Link>);
  await expect(await component.screenshot()).toMatchSnapshot();
});

test("Hover underline preserves the subtle Link hover color", async ({ mount }) => {
  const component = await mount(<Link href="#" variant="subtle">Documentation</Link>);
  const color = await component.evaluate(el => getComputedStyle(el).color);
  await component.hover();
  await expect.poll(() => component.evaluate(el => getComputedStyle(el).color)).not.toBe(color);
  await expect(component).toHaveCSS("text-decoration-line", "underline");
});

test("Inside running text a link is underlined at rest; on its own it follows the theme", async ({ mount }) => {
  const component = await mount(
    <div>
      <Text>
        Still stuck? <Link href="#contact">Contact us</Link> or <Link href="#faq" underline="hover">read the FAQ</Link>.
      </Text>
      <Alert title="Dues overdue">
        Pay now or <Link href="#plan">set up a plan</Link>.
      </Alert>
      <Link href="#alone">Standing alone</Link>
    </div>
  );
  await expect(component.getByRole("link", { name: "Contact us" })).toHaveCSS("text-decoration-line", "underline");
  await expect(component.getByRole("link", { name: "set up a plan" })).toHaveCSS("text-decoration-line", "underline");
  // An explicit policy still wins, and a link outside text is unchanged.
  await expect(component.getByRole("link", { name: "read the FAQ" })).toHaveCSS("text-decoration-line", "none");
  await expect(component.getByRole("link", { name: "Standing alone" })).toHaveCSS("text-decoration-line", "none");
});
