import Atlas from "@/components/Atlas";
import { NATIONAL } from "@/lib/data";
import { readProvinces } from "@/lib/serverData";
import styles from "./page.module.css";

export default async function Home() {
  // Read at build time from the pipeline's output, so the page ships with its periods and Türkiye's summary.
  const { donemler, iller } = await readProvinces();
  return (
    <main className={styles.main}>
      <Atlas periods={donemler} national={iller[NATIONAL].hiz} />
    </main>
  );
}
