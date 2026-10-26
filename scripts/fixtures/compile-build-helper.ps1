#requires -Version 7.2
param([Parameter(Mandatory)][string]$SourcePath,[switch]$CheckPluginSelection)
$ErrorActionPreference='Stop'
# Syntax/API-shape check against mock stubs; NOT compilation against Unity.
$stubs=@'
namespace UnityEngine { public static class Application { public static string unityVersion = "SIMULATED"; public static string dataPath = "SIMULATED/Assets"; } public static class JsonUtility { public static string ToJson(object value,bool pretty) { return "{}"; } } }
namespace UnityEditor.PackageManager {
 public enum PackageSource { BuiltIn, Embedded, Local, LocalTarball, Git, Registry }
 public class GitInfo { public string hash; }
 public class PackageInfo { public string name,version,resolvedPath; public PackageSource source; public GitInfo git; public static PackageInfo[] packages = new PackageInfo[0]; public static PackageInfo[] GetAllRegisteredPackages() { return packages; } }
}
namespace UnityEditor {
 public enum BuildTarget { StandaloneWindows64 }
 public enum BuildTargetGroup { Standalone }
 public enum ScriptingImplementation { Mono2x, IL2CPP }
 public static class PlayerSettings { public static ScriptingImplementation GetScriptingBackend(BuildTargetGroup t) { return ScriptingImplementation.Mono2x; } public static ScriptingImplementation GetScriptingBackend(Build.NamedBuildTarget t) { return ScriptingImplementation.Mono2x; } }
 public enum BuildOptions { None, Development }
 public enum ImportAssetOptions { ForceSynchronousImport }
 public sealed class EditorBuildSettingsScene { public bool enabled; public string path; public EditorBuildSettingsScene(string p,bool e) { path=p;enabled=e; } }
 public static class EditorBuildSettings { public static EditorBuildSettingsScene[] scenes = new EditorBuildSettingsScene[0]; }
 public static class EditorUserBuildSettings { public static BuildTarget activeBuildTarget = BuildTarget.StandaloneWindows64; }
 public class PluginImporter {
  public string assetPath; public bool compatible = true, included = true;
  public static PluginImporter[] importers = new PluginImporter[0];
  public static PluginImporter[] GetImporters(BuildTarget target) { return System.Linq.Enumerable.ToArray(System.Linq.Enumerable.Where(importers, plugin => plugin.compatible)); }
  public bool ShouldIncludeInBuild() { return included; }
 }
 public static class AssetDatabase {
  public static void Refresh(ImportAssetOptions o) {} public static void SaveAssets() {}
  public static string[] GetDependencies(string[] a,bool recursive) { return new string[0]; }
  public static string[] GetAllAssetPaths() { return new string[0]; }
  public static bool IsValidFolder(string path) { return false; }
 }
 public struct BuildPlayerOptions { public string[] scenes; public string locationPathName; public BuildTarget target; public BuildOptions options; }
 public static class BuildPipeline { public static Build.Reporting.BuildReport BuildPlayer(BuildPlayerOptions o) { return new Build.Reporting.BuildReport(); } }
}
namespace UnityEditor.Build { public struct NamedBuildTarget { public static NamedBuildTarget Standalone; } public class BuildFailedException : System.Exception { public BuildFailedException(string m) : base(m) {} } }
namespace UnityEditor.Build.Reporting {
 public enum BuildResult { Succeeded, Failed }
 public struct BuildSummary { public BuildResult result; public uint totalErrors; public UnityEditor.BuildOptions options; public UnityEditor.BuildTarget platform; public string outputPath; }
 public class BuildReport { public BuildSummary summary; }
}
'@
$code=(Get-Content -Raw -LiteralPath $SourcePath)+[Environment]::NewLine+$stubs
Add-Type -TypeDefinition $code -CompilerOptions '/define:UNITY_EDITOR,UNITY_2021_2_OR_NEWER'
if ($CheckPluginSelection) {
 $included=[UnityEditor.PluginImporter]::new();$included.assetPath='Assets/Plugins/Tests/RuntimeNative.dll'
 $editorOnly=[UnityEditor.PluginImporter]::new();$editorOnly.assetPath='Assets/Plugins/Tests/EditorOnly.dll';$editorOnly.compatible=$false
 $constrained=[UnityEditor.PluginImporter]::new();$constrained.assetPath='Assets/Plugins/Tests/ConstraintExcluded.dll';$constrained.included=$false
 [UnityEditor.PluginImporter]::importers=@($included,$editorOnly,$constrained)
 $method=[CodexGameStudio.Editor.StudioBuild].GetMethod('PluginDependencies',[Reflection.BindingFlags]'NonPublic,Static')
 $selected=@($method.Invoke($null,@([UnityEditor.BuildTarget]::StandaloneWindows64)))
 if ($selected.Count -ne 1 -or $selected[0] -ne $included.assetPath) { throw 'Mock plugin selection ignored platform/constraint facts' }
 'Mock Windows plugin selection passed; no real Unity importers were used.'
}
'Mock C# API-shape check passed. Actual Unity import/compile still required.'
