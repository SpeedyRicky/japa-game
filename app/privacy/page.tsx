import type { Metadata } from "next";
import { Doc } from "../launch/Doc";
import { DeleteData } from "./DeleteData";

export const metadata: Metadata = { title: "Privacy", description: "What Japa: The Great Escape keeps, where, and how to delete it." };

const REPO = "https://github.com/SpeedyRicky/japa-game";

export default function Privacy() {
  return (
    <Doc title="Privacy" updated="29 December 2026">
      <p><b>Short version:</b> there are no accounts. Everything you enter stays on your own device, and you can delete it all below.</p>

      <h2>What the game keeps, and where</h2>
      <ul>
        <li><b>Your profile</b> (username, avatar, the student or worker details, state, family in Canada), <b>your saves</b>, Japa Points, endings and settings: in your browser&apos;s storage on this device.</li>
        <li><b>Songs you add</b> under My music: in your browser&apos;s storage on this device. They are never uploaded.</li>
        <li>An <b>offline copy</b> of the game, so it opens without a connection.</li>
      </ul>
      <p>None of this is sent to us. We have no server that receives it and no database of players.</p>

      <h2>What leaves your device</h2>
      <ul>
        <li>Loading the game, its 3D models and its recorded voice lines, like any website. Our host (Vercel) keeps standard server logs, such as IP address and time, for security.</li>
        <li><b>Page views and loading speed</b>, measured by our host (Vercel Web Analytics and Speed Insights): anonymous, with no cookies and nothing you typed. They tell us which pages load and how fast.</li>
        <li><b>Play statistics and the Clean Japa leaderboard</b> are built in but <b>switched off</b>. If we ever switch them on, this page will say so first. They would send only a random id, route and ending names and counts, never your name or profile (the leaderboard shows your username only if you choose to). They stay off if your browser sends Do Not Track or Global Privacy Control.</li>
        <li>Share buttons open X (Twitter) or your phone&apos;s share sheet with text you can see and edit first.</li>
      </ul>

      <h2>Cookies</h2>
      <p>The game sets no cookies and uses no advertising or tracking.</p>

      <h2>Children</h2>
      <p>The game is for a general audience and collects nothing from anyone, so it collects nothing from children.</p>

      <h2>Delete your data</h2>
      <p>Signing out deletes your profile and current run. To delete everything (profile, saves, points, endings, settings, your songs and the offline copy) from this device:</p>
      <DeleteData />

      <h2>Questions</h2>
      <p>Open an issue on the game&apos;s <a href={`${REPO}/issues`} rel="noopener noreferrer">GitHub page</a>.</p>
    </Doc>
  );
}
