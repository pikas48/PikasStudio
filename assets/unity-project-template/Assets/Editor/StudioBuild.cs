#if UNITY_EDITOR
using System;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;

namespace CodexGameStudio.Editor
{
    public static class StudioBuild
    {
        public static void Prepare()
        {
            AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);
            AssetDatabase.SaveAssets();
            if (!string.IsNullOrEmpty(Arg("-studioPackageReport"))) ExportPackages();
            string report = Arg("-studioPrepareReport");
            if (string.IsNullOrWhiteSpace(report)) throw new BuildFailedException("Missing prepare report.");
            WriteNewReport(report, "{\"result\":\"Succeeded\",\"editor_version\":\"" + Escape(UnityEngine.Application.unityVersion) + "\"}");
        }

        public static void Perform()
        {
            string targetName = Arg("-studioTarget");
            string output = Arg("-studioOutput");
            string reportPath = Arg("-studioReport");
            if (string.IsNullOrWhiteSpace(targetName) || string.IsNullOrWhiteSpace(output) || string.IsNullOrWhiteSpace(reportPath))
                throw new BuildFailedException("Missing -studioTarget, -studioOutput, or -studioReport.");
            output = CheckedOutput(output, "Builds");
            reportPath = CheckedOutput(reportPath, Path.Combine("production", "runs"));

            BuildTarget target = ParseTarget(targetName);
            if (EditorUserBuildSettings.activeBuildTarget != target)
                throw new BuildFailedException("The active Editor build target must match the approved Windows target before collecting plugin facts.");
            string backend = CurrentBackend();
            if (backend != Arg("-studioExpectedBackend"))
                throw new BuildFailedException("Unity's scripting backend differs from the approved build plan. Check the project settings; do not silently switch it.");
            if (UnityEngine.Application.unityVersion != Arg("-studioExpectedEditor"))
                throw new BuildFailedException("This Unity Editor differs from the approved project version.");
            string prototype = Arg("-studioPrototypeScene");
            EditorBuildSettingsScene[] configured = EditorBuildSettings.scenes
                .Where(scene => scene.enabled)
                .ToArray();
            if (!string.IsNullOrEmpty(prototype))
            {
                prototype = prototype.Replace('\\', '/');
                if (!prototype.StartsWith("Assets/_Prototypes/", StringComparison.Ordinal) || !File.Exists(prototype) || !prototype.EndsWith(".unity", StringComparison.OrdinalIgnoreCase))
                    throw new BuildFailedException("Explicit prototype scene must exist under Assets/_Prototypes.");
                configured = new[] { new EditorBuildSettingsScene(prototype, true) };
            }
            if (configured.Length == 0)
                throw new BuildFailedException("No enabled scenes are configured in Build Settings.");
            if (string.IsNullOrEmpty(prototype) && string.Join("|", configured.Select(scene => scene.path.Replace('\\', '/'))) != Arg("-studioExpectedScenes"))
                throw new BuildFailedException("Enabled scene order differs from the approved build plan.");
            if (string.IsNullOrEmpty(prototype) && configured.Any(scene => scene.path.Replace('\\', '/').Contains("Assets/_Prototypes/")))
                throw new BuildFailedException("Prototype scene is enabled in release Build Settings.");
            if (string.IsNullOrEmpty(prototype) && AssetDatabase.GetDependencies(configured.Select(scene => scene.path).ToArray(), true).Any(value => value.StartsWith("Assets/_Prototypes/", StringComparison.Ordinal)))
                throw new BuildFailedException("Production scene depends on a prototype asset.");
            if (string.IsNullOrEmpty(prototype) && AssetDatabase.GetAllAssetPaths().Any(value => value.StartsWith("Assets/_Prototypes/", StringComparison.Ordinal) && value.Contains("/Resources/")))
                throw new BuildFailedException("Prototype Resources assets would be included in a production build.");

            CreateOutputParent(reportPath, Path.Combine("production", "runs"));
            CreateOutputParent(output, "Builds");
            BuildOptions options = HasFlag("-studioDevelopment") || !string.IsNullOrEmpty(prototype) ? BuildOptions.Development : BuildOptions.None;
            string buildStartedAt = DateTime.UtcNow.ToString("o");
            BuildReport report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = configured.Select(scene => scene.path).ToArray(),
                locationPathName = output,
                target = target,
                options = options
            });
            string result = report.summary.result.ToString();
            string[] resourceAssets = AssetDatabase.GetAllAssetPaths().Where(value => value.Contains("/Resources/") && !value.Contains("/Editor/")).ToArray();
            string[] pluginDependencies = PluginDependencies(target);
            string[] assetDependencies = AssetDatabase.GetDependencies(configured.Select(scene => scene.path).Concat(resourceAssets).ToArray(), true).Concat(pluginDependencies).Where(value => (value.StartsWith("Assets/", StringComparison.Ordinal) || value.StartsWith("Packages/", StringComparison.Ordinal)) && !AssetDatabase.IsValidFolder(value)).Distinct().OrderBy(value => value).ToArray();
            if (report.summary.platform != target || !string.Equals(Path.GetFullPath(report.summary.outputPath), Path.GetFullPath(output), StringComparison.OrdinalIgnoreCase))
                throw new BuildFailedException("Actual build target or output differs from the requested Windows player.");
            string json = "{"
                + "\"schema_version\":1,\"type\":\"build\","
                + "\"build_started_at\":\"" + buildStartedAt + "\",\"built_at\":\"" + DateTime.UtcNow.ToString("o") + "\","
                + "\"source_hash\":\"" + Escape(Arg("-studioSourceHash")) + "\","
                + "\"configuration\":\"" + (!string.IsNullOrEmpty(prototype) ? "prototype" : (report.summary.options & BuildOptions.Development) != 0 ? "development" : "release") + "\","
                + "\"editor_version\":\"" + Escape(UnityEngine.Application.unityVersion) + "\","
                + "\"scripting_backend\":\"" + Escape(CurrentBackend()) + "\",\"architecture\":\"x64\","
                + "\"build_plan_hash\":\"" + Escape(Arg("-studioBuildPlanHash")) + "\","
                + "\"result\":\"" + Escape(result) + "\","
                + "\"target\":\"" + Escape(targetName) + "\","
                + "\"output\":\"" + Escape(Arg("-studioRelativeOutput")) + "\","
                + "\"scenes\":[" + string.Join(",", configured.Select(scene => "\"" + Escape(scene.path) + "\"")) + "],"
                + "\"asset_dependencies\":[" + string.Join(",", assetDependencies.Select(value => "\"" + Escape(value.Replace('\\', '/')) + "\"")) + "],"
                + "\"plugin_dependencies\":[" + string.Join(",", pluginDependencies.Select(value => "\"" + Escape(value.Replace('\\', '/')) + "\"")) + "],"
                + "\"errors\":" + report.summary.totalErrors
                + "}";
            WriteNewReport(reportPath, json);
            if (report.summary.result != BuildResult.Succeeded)
                throw new BuildFailedException("BuildPipeline returned " + result + ".");
        }

        private static string Arg(string name)
        {
            string[] args = Environment.GetCommandLineArgs();
            for (int i = 0; i + 1 < args.Length; i++)
                if (args[i] == name) return args[i + 1];
            return null;
        }

        // Live Editor calls do not necessarily pass through the PowerShell guard.
        // Check existing ancestors and the leaf, including Windows junctions.
        private static string CheckedOutput(string destination, string area)
        {
            if (string.IsNullOrWhiteSpace(destination) || !Path.IsPathRooted(destination))
                throw new BuildFailedException("Output needs an absolute project path.");
            string tail = Regex.Replace(destination, "^[a-zA-Z]:", "");
            if (tail.Any(character => character == ':' || char.IsControl(character)))
                throw new BuildFailedException("Output paths cannot contain named streams or control characters.");
            string project = Path.GetFullPath(Path.GetDirectoryName(UnityEngine.Application.dataPath)).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
            string full = Path.GetFullPath(destination);
            string prefix = Path.Combine(project, area) + Path.DirectorySeparatorChar;
            if (!full.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
                throw new BuildFailedException("Output must stay under the project's " + area + ".");
            for (string cursor = full; !string.Equals(cursor, project, StringComparison.OrdinalIgnoreCase); cursor = Path.GetDirectoryName(cursor))
            {
                try
                {
                    if ((File.GetAttributes(cursor) & FileAttributes.ReparsePoint) != 0)
                        throw new BuildFailedException("Linked output paths are forbidden.");
                }
                catch (FileNotFoundException) { }
                catch (DirectoryNotFoundException) { }
            }
            if (File.Exists(full) || Directory.Exists(full))
                throw new BuildFailedException("Output must be fresh; existing files or directories are not overwritten.");
            return full;
        }

        private static string CreateOutputParent(string destination, string area)
        {
            string full = CheckedOutput(destination, area);
            Directory.CreateDirectory(Path.GetDirectoryName(full));
            return CheckedOutput(full, area);
        }

        private static void WriteNewReport(string destination, string contents)
        {
            string full = CreateOutputParent(destination, Path.Combine("production", "runs"));
            using (var stream = new FileStream(full, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            using (var writer = new StreamWriter(stream)) writer.Write(contents);
        }

        private static string[] PluginDependencies(BuildTarget target)
        {
            // Platform inclusion and define/delegate constraints, not folder names,
            // determine which native/managed plugins can enter this Windows build.
            return PluginImporter.GetImporters(target).Where(plugin => plugin.ShouldIncludeInBuild()).SelectMany(plugin =>
            {
                if (File.Exists(plugin.assetPath)) return new[] { plugin.assetPath };
                if (Directory.Exists(plugin.assetPath)) return Directory.GetFiles(plugin.assetPath, "*", SearchOption.AllDirectories).Where(file => !file.EndsWith(".meta", StringComparison.OrdinalIgnoreCase)).ToArray();
                throw new BuildFailedException("Included plugin source is missing: " + plugin.assetPath);
            }).Select(value => value.Replace('\\', '/')).Distinct().OrderBy(value => value).ToArray();
        }

        // Loaded-package discovery only: never install, resolve, or modify packages.
        public static void ExportPackages()
        {
            ExportPackagesToReport(Arg("-studioPackageReport"));
        }

        // Live CLI/MCP C# execution may pass this path without process arguments.
        public static void ExportPackagesToReport(string destination)
        {
            if (string.IsNullOrWhiteSpace(destination))
                throw new BuildFailedException("Missing package export report path.");
            string project = Path.GetFullPath(Path.GetDirectoryName(UnityEngine.Application.dataPath));
            string reportPath = CreateOutputParent(destination, Path.Combine("production", "runs"));
            var packages = UnityEditor.PackageManager.PackageInfo.GetAllRegisteredPackages().OrderBy(package => package.name).Select(package =>
            {
                if (!Regex.IsMatch(package.name ?? "", "^[a-zA-Z0-9][a-zA-Z0-9._-]{0,199}$"))
                    throw new BuildFailedException("Invalid resolved package name.");
                string original = Path.Combine(package.resolvedPath, "package.json");
                string copied = Path.Combine(Path.GetDirectoryName(reportPath), "package-metadata", package.name, "package.json");
                copied = CreateOutputParent(copied, Path.Combine("production", "runs"));
                File.Copy(original, copied, false);
                return new PackageEntry
                {
                    name = package.name, version = package.version, source = package.source.ToString().ToLowerInvariant(),
                    git_hash = package.git == null ? null : package.git.hash,
                    resolved_path = Path.GetFullPath(package.resolvedPath),
                    metadata = Path.GetRelativePath(project, copied).Replace('\\', '/'), metadata_sha256 = FileHash(copied)
                };
            }).ToArray();
            var exported = new PackageExport
            {
                editor_version = UnityEngine.Application.unityVersion, captured_at = DateTime.UtcNow.ToString("o"),
                manifest_sha256 = FileHash(Path.Combine(project, "Packages", "manifest.json")),
                lock_sha256 = File.Exists(Path.Combine(project, "Packages", "packages-lock.json")) ? FileHash(Path.Combine(project, "Packages", "packages-lock.json")) : null,
                packages = packages
            };
            WriteNewReport(reportPath, UnityEngine.JsonUtility.ToJson(exported, true));
        }

        [Serializable]
        public sealed class PackageExport
        {
            public int schema_version = 1;
            public string type = "unity-package-export";
            public string editor_version, captured_at, manifest_sha256, lock_sha256;
            public PackageEntry[] packages;
        }
        [Serializable]
        public sealed class PackageEntry
        {
            public string name, version, source, git_hash, resolved_path, metadata, metadata_sha256;
        }
        private static string FileHash(string file)
        {
            using (var stream = File.OpenRead(file))
            using (var sha = SHA256.Create())
                return BitConverter.ToString(sha.ComputeHash(stream)).Replace("-", "").ToLowerInvariant();
        }

        private static string CurrentBackend()
        {
#if UNITY_2021_2_OR_NEWER
            ScriptingImplementation implementation = PlayerSettings.GetScriptingBackend(NamedBuildTarget.Standalone);
#else
            ScriptingImplementation implementation = PlayerSettings.GetScriptingBackend(BuildTargetGroup.Standalone);
#endif
            return implementation == ScriptingImplementation.Mono2x ? "Mono" : implementation.ToString();
        }

        private static bool HasFlag(string name)
        {
            return Environment.GetCommandLineArgs().Any(arg => arg == name);
        }

        private static BuildTarget ParseTarget(string value)
        {
            switch (value)
            {
                case "StandaloneWindows64": return BuildTarget.StandaloneWindows64;
                default: throw new BuildFailedException("Unsupported build target: " + value);
            }
        }

        private static string Escape(string value)
        {
            return (value ?? string.Empty).Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\r", "\\r").Replace("\n", "\\n");
        }
    }
}
#endif
