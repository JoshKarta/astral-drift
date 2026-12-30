"use client";
import React from "react";
import AnswersForm from "@/components/forms/AnswersForm";

/** The answer form with a searchable country list instead of a text field. */
export default function AnswersFormForDummy(
  props: Omit<React.ComponentProps<typeof AnswersForm>, "countryPicker">,
) {
  return <AnswersForm {...props} countryPicker />;
}
