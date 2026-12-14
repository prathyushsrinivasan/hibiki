"""Regression checks for resuming optional audio preparation without source caches."""
import contextlib
import hashlib
import importlib.util
import io
import json
import pathlib
import shutil
import sys
import tempfile
import unittest
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("verify_pack_audio", ROOT / "scripts/verify-pack-audio.py")
preparation = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preparation)


class ResumePreparationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.out = pathlib.Path(self.temp.name)
        patch = mock.patch.object(preparation, "OUT", self.out)
        patch.start()
        self.addCleanup(patch.stop)
        self.source = {"language": "ja", "downloadUrl": "https://example.test/word.mp3"}
        self.item = ("ja-one", "ja", "word", self.source)
        path = self.out / "audio/ja/words/ja-one.m4a"
        path.parent.mkdir(parents=True)
        path.write_bytes(b"previously prepared audio")
        self.validation = {"kind": "word", "localPath": "audio/ja/words/ja-one.m4a", "preparedSha256": hashlib.sha256(path.read_bytes()).hexdigest()}

    def test_legacy_verified_audio_is_reused_only_with_matching_exported_source(self):
        self.assertTrue(preparation.reusable(self.item, self.validation, self.source))
        self.assertFalse(preparation.reusable(self.item, self.validation))
        changed = {**self.source, "downloadUrl": "https://example.test/different.mp3"}
        self.assertFalse(preparation.reusable(self.item, self.validation, changed))
        self.assertFalse(preparation.reusable(self.item, self.validation, {**self.source, "placeholder": True}))

    def test_changed_excerpt_bounds_force_preparation(self):
        source = {**self.source, "startSample": 0, "endSample": 1000, "sampleRate": 16000}
        validation = {**self.validation, "sourceFingerprint": preparation.source_fingerprint(source)}
        self.assertTrue(preparation.reusable((*self.item[:3], source), validation))
        changed = {**source, "endSample": 2000}
        self.assertFalse(preparation.reusable((*self.item[:3], changed), validation))

    def test_missing_corrupt_and_unexpected_paths_are_not_reused(self):
        self.assertFalse(preparation.reusable(self.item, {**self.validation, "localPath": "../elsewhere.m4a"}, self.source))
        path = self.out / self.validation["localPath"]
        path.write_bytes(b"damaged")
        self.assertFalse(preparation.reusable(self.item, self.validation, self.source))
        path.unlink()
        self.assertFalse(preparation.reusable(self.item, self.validation, self.source))

    def test_failed_pending_download_preserves_previous_verified_entries(self):
        sources = {"ja-one": self.source, "ja-two": {**self.source, "downloadUrl": "https://example.test/two.mp3"}}
        (self.out / "isolated-recording-sources.json").write_text(json.dumps(sources), encoding="utf-8")
        (self.out / "ja-fixture.json").write_text(json.dumps({"entries": [{"id": "ja-one", "wordAudio": self.source}]}), encoding="utf-8")
        ledger = self.out / "word-audio-validation.json"
        ledger.write_text(json.dumps({"ja-one": self.validation}), encoding="utf-8")
        with mock.patch.object(sys, "argv", ["verify-pack-audio.py", "--words"]), mock.patch.object(preparation, "prepare", side_effect=OSError("connection interrupted")) as prepare, contextlib.redirect_stdout(io.StringIO()):
            with self.assertRaises(SystemExit) as error:
                preparation.main()
        self.assertEqual(error.exception.code, 1)
        prepare.assert_called_once()
        self.assertEqual(prepare.call_args.args[0][0], "ja-two")
        results = json.loads(ledger.read_text(encoding="utf-8"))
        self.assertEqual(results["ja-one"], self.validation)
        self.assertEqual(results["ja-two"]["error"], "connection interrupted")


class RefreshExportsTests(unittest.TestCase):
    def test_audio_refresh_preserves_curriculum_and_source_snapshots_without_caches(self):
        spec = importlib.util.spec_from_file_location("create_level_packs", ROOT / "scripts/create-level-packs.py")
        exports = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(exports)
        with tempfile.TemporaryDirectory() as temp:
            out = pathlib.Path(temp)
            for path in (ROOT / "content/level-packs").glob("*.json"):
                shutil.copyfile(path, out / path.name)
            shutil.copytree(ROOT / "content/level-packs/audio", out / "audio")
            manifest = json.loads((out / "manifest.json").read_text(encoding="utf-8"))
            before = {p["id"]: json.loads((out / p["path"]).read_text(encoding="utf-8"))["entries"] for p in manifest["packs"]}
            with mock.patch.object(exports, "OUT", out), mock.patch.object(exports, "dictionaries", side_effect=AssertionError("Corpus cache must not be read")), mock.patch.object(exports, "sentence_candidates", side_effect=AssertionError("Corpus cache must not be read")), mock.patch.object(sys, "argv", ["create-level-packs.py", "--refresh-audio"]), contextlib.redirect_stdout(io.StringIO()):
                exports.main()
            refreshed = json.loads((out / "manifest.json").read_text(encoding="utf-8"))
            self.assertEqual(manifest["sourceSnapshots"], refreshed["sourceSnapshots"])
            for inventory in refreshed["packs"]:
                entries = json.loads((out / inventory["path"]).read_text(encoding="utf-8"))["entries"]
                if inventory["id"].startswith("fr-"):
                    self.assertEqual(before[inventory["id"]], entries)
                for previous, current in zip(before[inventory["id"]], entries, strict=True):
                    fields = ("id", "text", "reading", "meaning", "partOfSpeech")
                    if current["language"] != "fr":
                        fields += ("kana", "dictionaryId", "pinyinNumeric", "tones")
                    for field in fields:
                        self.assertEqual(previous[field], current[field], field)
                    for field in ("text", "reading", "meaning", "source"):
                        self.assertEqual(previous["example"][field], current["example"][field], field)
                self.assertEqual(inventory["sha256"], hashlib.sha256((out / inventory["path"]).read_bytes()).hexdigest())
                self.assertTrue((out / (inventory["id"] + ".csv")).is_file())
            self.assertTrue((out / "hibiki-level-packs.xlsx").is_file())
            sources_path = out / "isolated-recording-sources.json"
            sources = json.loads(sources_path.read_text(encoding="utf-8"))
            words = before["ja-beginner-1"]
            first, second = words[0], words[1]
            sources[first["id"]]["downloadUrl"] = "https://example.test/changed-source.mp3"
            sources_path.write_text(json.dumps(sources), encoding="utf-8")
            (out / second["wordAudio"]["localPath"]).write_bytes(b"corrupted audio")
            with mock.patch.object(exports, "OUT", out), mock.patch.object(sys, "argv", ["create-level-packs.py", "--refresh-audio"]), contextlib.redirect_stdout(io.StringIO()):
                exports.main()
            refreshed_words = json.loads((out / "ja-beginner-1.json").read_text(encoding="utf-8"))["entries"]
            for word in refreshed_words[:2]:
                self.assertTrue(word["wordAudio"]["placeholder"])
                self.assertIsNone(word["wordAudio"]["localPath"])


class ArchiveDownloadTests(unittest.TestCase):
    def setUp(self):
        spec = importlib.util.spec_from_file_location("download_fleurs", ROOT / "scripts/download-fleurs-pack-audio.py")
        self.downloads = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.downloads)
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.cache = pathlib.Path(self.temp.name)
        self.downloads.r["CACHE"] = self.cache
        self.data = b"complete official archive"
        self.job = ("ja", "ja_jp", "test", len(self.data), hashlib.sha256(self.data).hexdigest())
        self.path = self.cache / "fleurs-ja-test.tar.gz"
        self.part = self.path.with_suffix(".part")

    def response(self, data, status=200, content_range=None):
        response = io.BytesIO(data)
        response.status = status
        response.headers = {"Content-Range": content_range} if content_range else {}
        return response

    def test_partial_download_resumes_with_range_and_verifies_full_hash(self):
        self.part.write_bytes(self.data[:8])
        response = self.response(self.data[8:], 206, f"bytes 8-{len(self.data)-1}/{len(self.data)}")
        with mock.patch.object(self.downloads.urllib.request, "urlopen", return_value=response) as request, contextlib.redirect_stdout(io.StringIO()):
            self.downloads.download(self.job)
        self.assertEqual(request.call_args.args[0].get_header("Range"), "bytes=8-")
        self.assertEqual(self.path.read_bytes(), self.data)
        self.assertFalse(self.part.exists())

    def test_server_ignoring_range_restarts_instead_of_appending(self):
        self.part.write_bytes(self.data[:8])
        with mock.patch.object(self.downloads.urllib.request, "urlopen", return_value=self.response(self.data)), contextlib.redirect_stdout(io.StringIO()):
            self.downloads.download(self.job)
        self.assertEqual(self.path.read_bytes(), self.data)

    def test_same_size_corruption_is_not_accepted_as_cached_archive(self):
        self.path.write_bytes(b"x" * len(self.data))
        with mock.patch.object(self.downloads.urllib.request, "urlopen", return_value=self.response(self.data)) as request, contextlib.redirect_stdout(io.StringIO()):
            self.downloads.download(self.job)
        request.assert_called_once()
        self.assertEqual(self.path.read_bytes(), self.data)

    def test_complete_partial_is_verified_without_another_network_request(self):
        self.part.write_bytes(self.data)
        with mock.patch.object(self.downloads.urllib.request, "urlopen") as request, contextlib.redirect_stdout(io.StringIO()):
            self.downloads.download(self.job)
        request.assert_not_called()
        self.assertEqual(self.path.read_bytes(), self.data)

    def test_wrong_range_and_hash_mismatch_cannot_publish_archive(self):
        self.part.write_bytes(self.data[:8])
        response = self.response(self.data[8:], 206, "bytes 9-23/24")
        with mock.patch.object(self.downloads.urllib.request, "urlopen", return_value=response):
            with self.assertRaisesRegex(ValueError, "resume range"):
                self.downloads.download(self.job)
        self.assertFalse(self.path.exists())
        with mock.patch.object(self.downloads.urllib.request, "urlopen", return_value=self.response(b"x" * len(self.data))):
            with self.assertRaisesRegex(ValueError, "hash/size mismatch"):
                self.downloads.download(self.job)
        self.assertFalse(self.path.exists())


    def test_parallel_ranges_keep_order_and_resume_from_the_saved_prefix(self):
        output = io.BytesIO(self.data[:5])
        output.seek(0, io.SEEK_END)
        digest = hashlib.sha256(self.data[:5])
        def request(request, **kwargs):
            start, end = map(int, request.get_header("Range").removeprefix("bytes=").split("-"))
            return self.response(self.data[start:end+1], 206, f"bytes {start}-{end}/{len(self.data)}")
        with mock.patch.object(self.downloads.urllib.request, "urlopen", side_effect=request):
            self.downloads.append_ranges("https://example.test/archive", output, digest, 5, len(self.data), "ja", "test", 2, chunk_size=8)
        self.assertEqual(output.getvalue(), self.data)
        self.assertEqual(digest.hexdigest(), hashlib.sha256(self.data).hexdigest())


if __name__ == "__main__":
    unittest.main()
