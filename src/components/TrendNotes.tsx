import notes from "../trend-notes.json";
export default function TrendNotes() {
  return (
    <details className="trend-notes">
      <summary>4 Gen Z reading notes</summary>
      <p>
        Text only. Tap a term to check its meaning and see how friends use it.
      </p>
      {notes.map((item) => (
        <details key={item.text}>
          <summary>
            <span lang="ja">{item.text}</span> · {item.reading}
          </summary>
          <p>
            <strong>{item.meaning}</strong>
          </p>
          <p>{item.register}</p>
          <p lang="ja">{item.example}</p>
          <small>{item.exampleReading}</small>
          <p>{item.exampleMeaning}</p>
        </details>
      ))}
      <p>
        Usage sources include{" "}
        <a
          href="https://simeji.me/blog/details/16125"
          target="_blank"
          rel="noreferrer"
        >
          Simeji’s 2026 youth survey
        </a>{" "}
        and{" "}
        <a
          href="https://dictionary.sanseido-publ.co.jp/shingo/2026/archive/2025/Preference02.html"
          target="_blank"
          rel="noreferrer"
        >
          Sanseido’s 2025 entry on ビジュ
        </a>
        .
      </p>
    </details>
  );
}
