import { redirect } from "next/navigation";

/** ChatGPT-style: home is the chat experience. */
export default function HomePage() {
  redirect("/chat");
}
