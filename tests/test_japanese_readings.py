"""Month names must survive preparation without numeric/particle token errors."""
import pathlib
import runpy
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
read_sentence = runpy.run_path(str(ROOT / "scripts/create-content-catalogue.py"))["sentence_reading"]


class CalendarReadingsTests(unittest.TestCase):
    def test_months_are_atomic_with_irregular_readings(self):
        for month, expected in [(2, "nigatsu"), (4, "shigatsu"), (7, "shichigatsu"), (8, "hachigatsu"), (9, "kugatsu"), (12, "juunigatsu")]:
            with self.subTest(month=month):
                self.assertTrue(read_sentence(f"{month}月に決めた。", "ja").startswith(expected + " ni "))

    def test_multiple_months_preserve_sentence_and_mandarin(self):
        self.assertEqual(read_sentence("8月と2月", "ja"), "hachigatsu to nigatsu")
        self.assertNotIn("hachigatsu", read_sentence("8月", "zh"))


if __name__ == "__main__":
    unittest.main()
