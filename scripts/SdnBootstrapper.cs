using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;

[assembly: AssemblyTitle("Sdn Installer")]
[assembly: AssemblyProduct("سدن — نظام إدارة مخزون الألواح")]
[assembly: AssemblyCompany("Sdn Systems")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Program
{
    private const string Magic = "SDNZIP01";

    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);

        var form = new Form
        {
            FormBorderStyle = FormBorderStyle.None,
            StartPosition = FormStartPosition.CenterScreen,
            ClientSize = new Size(360, 128),
            BackColor = Color.FromArgb(14, 25, 19),
            ForeColor = Color.FromArgb(243, 246, 239),
            RightToLeft = RightToLeft.Yes,
            RightToLeftLayout = true,
            ShowInTaskbar = true,
            Text = "معالج تثبيت سدن",
        };
        var title = new Label
        {
            Text = "سدن | جاري تحضير معالج التثبيت...",
            Font = new Font("Segoe UI", 10.5f, FontStyle.Bold),
            AutoSize = false,
            Dock = DockStyle.Top,
            Height = 56,
            TextAlign = ContentAlignment.BottomCenter,
        };
        var bar = new ProgressBar
        {
            Style = ProgressBarStyle.Marquee,
            MarqueeAnimationSpeed = 24,
            Width = 280,
            Height = 10,
            Location = new Point(40, 72),
        };
        form.Controls.Add(bar);
        form.Controls.Add(title);

        form.Shown += async (s, e) =>
        {
            try
            {
                string tempDir = Path.Combine(Path.GetTempPath(), "SdnSetup_" + Process.GetCurrentProcess().Id);
                string exePath = await Task.Run(() => ExtractPayload(tempDir));
                var psi = new ProcessStartInfo
                {
                    FileName = exePath,
                    Arguments = string.Format("--sdn-installer \"--setup-src={0}\" \"--temp-dir={0}\"", tempDir),
                    WorkingDirectory = tempDir,
                    UseShellExecute = true,
                };
                Process.Start(psi);
                form.Close();
            }
            catch (Exception ex)
            {
                MessageBox.Show("تعذر تشغيل معالج التثبيت:\n" + ex.Message, "سدن", MessageBoxButtons.OK, MessageBoxIcon.Error);
                form.Close();
            }
        };

        Application.Run(form);
    }

    private static string ExtractPayload(string targetDir)
    {
        string selfPath = Process.GetCurrentProcess().MainModule.FileName;
        if (Directory.Exists(targetDir)) Directory.Delete(targetDir, true);
        Directory.CreateDirectory(targetDir);
        string zipPath = Path.Combine(targetDir, "_payload.zip");

        using (var fs = new FileStream(selfPath, FileMode.Open, FileAccess.Read, FileShare.Read))
        {
            if (fs.Length < 16) throw new InvalidDataException("حزمة التثبيت غير مكتملة.");
            fs.Seek(-16, SeekOrigin.End);
            byte[] footer = new byte[16];
            fs.Read(footer, 0, 16);
            string tag = Encoding.ASCII.GetString(footer, 8, 8);
            if (tag != Magic) throw new InvalidDataException("توقيع حزمة التثبيت غير صالح.");
            long zipLen = BitConverter.ToInt64(footer, 0);
            long zipOffset = fs.Length - 16 - zipLen;
            if (zipOffset <= 0 || zipLen <= 0) throw new InvalidDataException("حجم الحزمة غير صالح.");

            fs.Seek(zipOffset, SeekOrigin.Begin);
            using (var outZip = new FileStream(zipPath, FileMode.Create, FileAccess.Write))
            {
                byte[] buf = new byte[1024 * 1024];
                long remaining = zipLen;
                while (remaining > 0)
                {
                    int read = fs.Read(buf, 0, (int)Math.Min(buf.Length, remaining));
                    if (read <= 0) break;
                    outZip.Write(buf, 0, read);
                    remaining -= read;
                }
            }
        }

        ZipFile.ExtractToDirectory(zipPath, targetDir);
        File.Delete(zipPath);
        string appExe = Path.Combine(targetDir, "Sdn.exe");
        if (!File.Exists(appExe)) throw new FileNotFoundException("تعذر العثور على Sdn.exe داخل الحزمة.", appExe);
        return appExe;
    }
}
