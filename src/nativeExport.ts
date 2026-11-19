import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

const directory = Directory.Cache;
const root = "hibiki-exports";

function base64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function exportNativeFile(blob: Blob, filename: string) {
  await Filesystem.mkdir({ path: root, directory, recursive: true }).catch(
    async (error) => {
      // mkdir reports an existing directory as an error on some plugin versions.
      const existing = await Filesystem.stat({ path: root, directory });
      if (existing.type !== "directory") throw error;
    },
  );
  const { files } = await Filesystem.readdir({ path: root, directory });
  // Share recipients may read a file after the chooser returns. Keep successful
  // exports in Android's temporary cache for a day instead of deleting at return.
  await Promise.all(
    files
      .filter((file) => file.mtime < Date.now() - 86400000)
      .map((file) =>
        Filesystem.rmdir({
          path: `${root}/${file.name}`,
          directory,
          recursive: true,
        }).catch(() => {}),
      ),
  );
  const folder = `${root}/${crypto.randomUUID()}`;
  const path = `${folder}/${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  await Filesystem.writeFile({ path, directory, data: "", recursive: true });
  try {
    // Bound each bridge message so larger backups do not require a second full
    // base64 copy of the file in WebView memory.
    const chunkSize = 256 * 1024;
    for (let offset = 0; offset < blob.size; offset += chunkSize) {
      await Filesystem.appendFile({
        path,
        directory,
        data: await base64(blob.slice(offset, offset + chunkSize)),
      });
    }
    const { uri } = await Filesystem.getUri({ path, directory });
    await Share.share({
      title: filename,
      dialogTitle: "Save or share your Hibiki file",
      files: [uri],
    });
  } catch (error) {
    await Filesystem.rmdir({ path: folder, directory, recursive: true }).catch(
      () => {},
    );
    throw error;
  }
}
