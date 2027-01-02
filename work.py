"""Prepares songs in a program of its own, which ends when no more are waiting.

The AI libraries and the graphics driver keep a gigabyte or more once they were used, and only the end of a program
gives that back. So the server, which runs all evening, never loads them."""
import logging
import multiprocessing
import os
import sys
import threading

import pipeline
from pipeline import Problem

log = logging.getLogger("karaoke")
_new = multiprocessing.get_context("spawn")


class Helper:
    def __init__(self):
        self.program = self.line = None

    def prepare(self, vid, report, what="process"):
        """Like pipeline.process, or another function of the pipeline, but elsewhere."""
        if not self.program or not self.program.is_alive():
            self.close()
            self.line, far = _new.Pipe()
            self.program = _new.Process(target=_work, args=(far,), daemon=True)
            self.program.start()
            far.close()
        try:
            self.line.send((what, vid))
            while True:
                kind, what = self.line.recv()
                if kind == "stage":
                    report(what)
                elif kind == "problem":
                    raise Problem(what)
                elif kind == "error":
                    raise RuntimeError(what)
                else:
                    return
        except (EOFError, OSError):
            self.close()
            raise Problem("The program that prepares songs has stopped. Perhaps the memory of this PC was full. Close other apps and try again.") from None

    def close(self):
        """Ends the program and waits until its memory is free."""
        if self.line:
            self.line.close()
        if self.program:
            self.program.join()
        self.program = self.line = None


def _work(line):
    logging.basicConfig(level=logging.WARNING)
    threading.Thread(target=_leave_with_the_server, daemon=True).start()
    while True:
        try:
            what, vid = line.recv()
        except (EOFError, OSError):      # nothing left to do
            return
        try:
            getattr(pipeline, what)(vid, lambda stage: line.send(("stage", stage)))
            answer = "done", None
        except Problem as e:
            answer = "problem", str(e)
        except Exception as e:
            log.exception("processing %s failed", vid)
            answer = "error", str(e)
        if "torch" in sys.modules:
            pipeline.free_gpu()
        line.send(answer)


def _leave_with_the_server():
    multiprocessing.parent_process().join()
    os._exit(1)
