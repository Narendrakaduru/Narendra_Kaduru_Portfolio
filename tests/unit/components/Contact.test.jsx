import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const sendForm = vi.fn();

vi.mock("emailjs-com", () => ({
  default: { sendForm: (...args) => sendForm(...args) },
}));

const { default: Contact } = await import("../../../src/components/Contact/Contact.jsx");

function fillForm() {
  fireEvent.change(document.getElementById("name"), { target: { value: "Ada Lovelace" } });
  fireEvent.change(document.getElementById("email"), {
    target: { value: "ada@example.com" },
  });
  fireEvent.change(document.getElementById("subject"), {
    target: { value: "Pipeline review" },
  });
  fireEvent.change(document.getElementById("message"), {
    target: { value: "Can we review the deployment pipeline together?" },
  });
}

describe("Contact form", () => {
  beforeEach(() => {
    sendForm.mockReset();
  });

  it("renders an accessible, labelled form", () => {
    render(<Contact />);

    expect(screen.getByLabelText("Name")).toBeRequired();
    expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Subject")).toBeRequired();
    expect(screen.getByLabelText("Message")).toBeRequired();
    expect(screen.getByRole("button", { name: /send message/i })).toBeEnabled();
  });

  it("keeps the honeypot out of the tab order and the accessibility tree", () => {
    const { container } = render(<Contact />);

    const honeypot = container.querySelector(".contact-honeypot");
    const field = container.querySelector("#website");
    expect(honeypot).toHaveAttribute("aria-hidden", "true");
    expect(field).toHaveAttribute("tabindex", "-1");
    expect(field).toHaveAttribute("autocomplete", "off");
  });

  it("masks honeypot submissions as success without calling EmailJS", async () => {
    const user = userEvent.setup();
    const { container } = render(<Contact />);

    fillForm();
    fireEvent.change(container.querySelector("#website"), {
      target: { value: "https://spam.example" },
    });
    await user.click(screen.getByRole("button", { name: /send message/i }));

    expect(await screen.findByText(/message dispatched successfully/i)).toBeInTheDocument();
    expect(sendForm).not.toHaveBeenCalled();
  });

  it("sends through EmailJS after the anti-bot delay and resets the form", async () => {
    sendForm.mockResolvedValue({ status: 200, text: "OK" });
    const user = userEvent.setup();
    render(<Contact />);

    fillForm();
    // Pretend the visitor needed more than the minimum fill time.
    const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 5000);
    await user.click(screen.getByRole("button", { name: /send message/i }));
    clock.mockRestore();

    expect(sendForm).toHaveBeenCalledTimes(1);
    expect(sendForm.mock.calls[0][0]).toBe("service_8ei1rhg");
    expect(await screen.findByText(/message dispatched successfully/i)).toBeInTheDocument();
    expect(document.getElementById("name").value).toBe("");
  });

  it("allows an immediate retry after a delivery failure", async () => {
    sendForm
      .mockRejectedValueOnce({ text: "network down" })
      .mockResolvedValueOnce({ status: 200, text: "OK" });
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Contact />);

    fillForm();
    const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 5000);
    await user.click(screen.getByRole("button", { name: /send message/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/transmission failed/i);

    // The cooldown is reset on failure, so a retry is allowed immediately.
    await user.click(screen.getByRole("button", { name: /send message/i }));
    clock.mockRestore();
    expect(sendForm).toHaveBeenCalledTimes(2);
  });
});
