import type { Metadata } from "next";
import Link from "next/link";
import { Doc } from "../launch/Doc";

export const metadata: Metadata = { title: "Terms", description: "The terms for playing Japa: The Great Escape." };

export default function Terms() {
  return (
    <Doc title="Terms of use" updated="29 December 2026">
      <h2>A game, not advice</h2>
      <p>Japa: The Great Escape is a simulation game. It is <b>not legal or immigration advice</b>. Rules, fees, scores and
        processing times change; always check the official Government of Canada site (<a href="https://www.canada.ca/en/services/immigration-citizenship.html" rel="noopener noreferrer">canada.ca</a>) or a licensed
        immigration consultant (RCIC) or lawyer before you act.</p>

      <h2>Fraud is never the answer</h2>
      <p>In the game, fake documents, bribes and lying to an officer end your run. In real life they can mean a refusal,
        a five-year ban from Canada for misrepresentation, or prosecution. The game shows them only to warn against them.</p>

      <h2>Using the game</h2>
      <ul>
        <li>It is free to play, with no purchases.</li>
        <li>Pick a username that isn&apos;t offensive and doesn&apos;t pretend to be someone else, especially if you choose to show it on a leaderboard.</li>
        <li>Songs you add under My music must be ones you have the right to play. They stay on your device.</li>
        <li>Don&apos;t attack, overload or copy the service to pass it off as yours.</li>
      </ul>

      <h2>No warranty</h2>
      <p>The game is provided as it is. We do our best to keep it working and accurate but can&apos;t promise it always will,
        and we aren&apos;t liable for decisions you make based on it.</p>

      <h2>Your data</h2>
      <p>See the <Link href="/privacy">Privacy page</Link>: everything stays on your device, and you can delete it there.</p>

      <h2>Changes</h2>
      <p>If these terms change, the date above changes with them.</p>
    </Doc>
  );
}
