# Source this before any test that opens the headless browser: the shell state is not kept between calls.
# The browser of this machine needs a few shared libraries that are not installed in the system. They were unpacked from
# the distribution's packages into a cache directory; point PL_BROWSER_LIBS at them when they live somewhere else.
export LD_LIBRARY_PATH="${PL_BROWSER_LIBS:-$HOME/.cache/panlabs/chrome-libs/root/usr/lib/x86_64-linux-gnu}:${LD_LIBRARY_PATH:-}"
