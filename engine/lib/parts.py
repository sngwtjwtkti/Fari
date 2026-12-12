"""Verified part geometry for CAD. Designs are assembled from these (and from parts/library.json spec cards), not invented.
Fasteners, bearings and threads come from bd_warehouse (standard ISO/DIN sizes); anything else comes from a library.json card's
'dims_mm' as a proxy block (exported as proxy_<name>.stl, which the printability gate skips because it is a bought part)."""
import json, os
from build123d import Box, Pos

LIB = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "parts", "library.json")

def card(key):
    lib = json.load(open(LIB))
    if key not in lib: raise KeyError(f"{key} is not in parts/library.json: add a sourced spec card first")
    return lib[key]

def screw(size="M3-0.5", length=10, kind="socket"):
    """ISO socket-head cap screw (kind='socket') or ISO button/hex head; real head and shank dimensions."""
    from bd_warehouse.fastener import SocketHeadCapScrew, ButtonHeadScrew, HexHeadScrew
    cls = {"socket": SocketHeadCapScrew, "button": ButtonHeadScrew, "hex": HexHeadScrew}[kind]
    return cls(size=size, length=length, simple=True)

def nut(size="M3-0.5"):
    from bd_warehouse.fastener import HexNut
    return HexNut(size=size, fastener_type="iso4032", simple=True)

def bearing(size="M8-22-7", kind="SingleRowDeepGrooveBallBearing"):
    from bd_warehouse import bearing as B
    return getattr(B, kind)(size=size, bearing_type="SKT")

def proxy_block(key):
    """A bought part as a block of its published size, for fit checks. Needs 'dims_mm': [x, y, z] on the library card."""
    c = card(key)
    if "dims_mm" not in c: raise KeyError(f"{key} has no dims_mm in the library; add the published size with its source")
    x, y, z = c["dims_mm"]
    return Box(x, y, z)
