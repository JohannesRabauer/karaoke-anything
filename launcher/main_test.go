package main

import (
	"syscall"
	"testing"
	"time"
	"unsafe"
)

// Presses a button of the real message box and checks what the launcher makes of it.
func TestAskParty(t *testing.T) {
	user := syscall.NewLazyDLL("user32.dll")
	title, _ := syscall.UTF16PtrFromString("Karaoke Anything")
	class, _ := syscall.UTF16PtrFromString("#32770")
	for button, want := range map[uintptr]string{6: "yes", 7: "no", 2: "cancel"} {
		go func() {
			for range 100 {
				if w, _, _ := user.NewProc("FindWindowW").Call(uintptr(unsafe.Pointer(class)), uintptr(unsafe.Pointer(title))); w != 0 {
					user.NewProc("PostMessageW").Call(w, 0x111, button, 0)
					return
				}
				time.Sleep(20 * time.Millisecond)
			}
		}()
		if got := askParty(); got != want {
			t.Errorf("button %d: got %q, want %q", button, got, want)
		}
	}
}
