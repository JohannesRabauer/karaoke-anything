// The Windows .exe: unpacks the app next to the user's other programs, then starts it.
// The large parts (Python, PyTorch, models) are downloaded by uv and by the app on first use.
package main

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	_ "embed"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

//go:embed payload.zip
var payload []byte

const address = "http://localhost:8765"

var german = func() bool {
	id, _, _ := syscall.NewLazyDLL("kernel32.dll").NewProc("GetUserDefaultUILanguage").Call()
	return id&0x3ff == 7
}()

func say(english, deutsch string) string {
	if german {
		return deutsch
	}
	return english
}

// askParty returns "yes", "no" or "cancel".
func askParty() string {
	const yesNoCancel, question, foreground = 0x3, 0x20, 0x10000
	text, _ := syscall.UTF16PtrFromString(say(
		"Let other devices in your network use the app, too?\n\nYes: this PC becomes a home server for your other PCs, TVs and phones. Guests can add songs and throw emojis on stage. Use this on your home network only.\nNo: only this PC. You can change it on the home page at any time.",
		"Dürfen auch andere Geräte in deinem Netzwerk die App benutzen?\n\nJa: Dieser PC wird zum Heimserver für deine anderen PCs, Fernseher und Handys. Gäste können Songs hinzufügen und Emojis auf die Bühne werfen. Nur im Heimnetz benutzen.\nNein: nur dieser PC. Das kannst du auf der Startseite jederzeit ändern."))
	title, _ := syscall.UTF16PtrFromString("Karaoke Anything")
	r, _, _ := syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(
		0, uintptr(unsafe.Pointer(text)), uintptr(unsafe.Pointer(title)), yesNoCancel|question|foreground)
	switch r {
	case 6:
		return "yes"
	case 7:
		return "no"
	}
	return "cancel"
}

// unpack writes the app to its folder, unless this exact version is already there.
func unpack(dir string) error {
	sum := sha256.Sum256(payload)
	version, marker := hex.EncodeToString(sum[:]), filepath.Join(dir, ".version")
	if have, err := os.ReadFile(marker); err == nil && string(have) == version {
		return nil
	}
	if err := os.RemoveAll(dir); err != nil {
		return err
	}
	z, err := zip.NewReader(bytes.NewReader(payload), int64(len(payload)))
	if err != nil {
		return err
	}
	for _, f := range z.File {
		path := filepath.Join(dir, filepath.FromSlash(f.Name))
		if !strings.HasPrefix(path, dir+string(os.PathSeparator)) {
			return fmt.Errorf("unexpected path %q", f.Name)
		}
		if f.FileInfo().IsDir() {
			continue
		}
		if err := write(f, path); err != nil {
			return err
		}
	}
	return os.WriteFile(marker, []byte(version), 0o644)
}

func write(f *zip.File, path string) error {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	in, err := f.Open()
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.Create(path)
	if err != nil {
		return err
	}
	if _, err := io.Copy(out, in); err != nil {
		out.Close()
		return err
	}
	return out.Close()
}

func run() error {
	args := os.Args[1:]
	if len(args) == 0 {
		quick := http.Client{Timeout: 2 * time.Second}
		if r, err := quick.Get(address + "/api/settings"); err == nil {
			r.Body.Close()
			return exec.Command("rundll32", "url.dll,FileProtocolHandler", address).Run()
		}
		switch askParty() {
		case "yes":
			args = []string{"--lan"}
		case "no":
			args = []string{"--local"}
		case "cancel":
			return nil
		}
	}
	local, err := os.UserCacheDir() // %LocalAppData%
	if err != nil {
		return err
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return err
	}
	dir := filepath.Join(local, "Karaoke Anything", "app")
	if err := unpack(dir); err != nil {
		return err
	}
	data := os.Getenv("KARAOKE_HOME")
	if data == "" {
		data = filepath.Join(home, ".karaoke")
	}
	venv := filepath.Join(data, "venv")
	if _, err := os.Stat(venv); err != nil {
		fmt.Println(say("First start: downloading about 3 GB of software. This happens only once.",
			"Erster Start: Etwa 3 GB Software werden heruntergeladen. Das passiert nur einmal."))
	}
	fmt.Println(say("Keep this window open while you sing. Close it to stop the karaoke.",
		"Lass dieses Fenster offen, solange du singst. Schließe es, um das Karaoke zu beenden."))
	c := exec.Command(filepath.Join(dir, "uv.exe"), append([]string{"run", "--frozen", "python", "app.py", "--open"}, args...)...)
	c.Dir = dir
	c.Env = append(os.Environ(), "KARAOKE_HOME="+data, "UV_PROJECT_ENVIRONMENT="+venv, "PYTHONUTF8=1")
	c.Stdin, c.Stdout, c.Stderr = os.Stdin, os.Stdout, os.Stderr
	return c.Run()
}

func main() {
	syscall.NewLazyDLL("kernel32.dll").NewProc("SetConsoleOutputCP").Call(65001)
	if err := run(); err != nil {
		fmt.Println(say("Karaoke Anything stopped: ", "Karaoke Anything wurde beendet: "), err)
		fmt.Print(say("Press Enter to close.", "Zum Schließen Enter drücken."))
		fmt.Scanln()
		os.Exit(1)
	}
}
