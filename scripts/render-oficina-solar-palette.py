from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUTPUT = Path("/home/ubuntu/webdev-static-assets/oficina-solar-palette.png")
WIDTH, HEIGHT = 1800, 1360

colors = [
    ("Papel", "#FFF9ED", "Fundo de leitura"),
    ("Tinta", "#172126", "Texto e contorno"),
    ("Barro", "#C64C31", "Ação principal"),
    ("Barro escuro", "#9E311F", "Ação ativa"),
    ("Petróleo", "#006D77", "Dados e filtros"),
    ("Petróleo suave", "#CBE7E4", "Superfície de dados"),
    ("Cítrico", "#D7F052", "Destaque editorial"),
    ("Superfície", "#F2E9D8", "Cards e painéis"),
    ("Foco", "#005FCC", "Acessibilidade"),
]

def font(size, bold=False):
    name = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
    return ImageFont.truetype(name, size)

def contrast_text(hex_color):
    hex_color = hex_color.lstrip("#")
    red, green, blue = (int(hex_color[index:index + 2], 16) for index in (0, 2, 4))
    luminance = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255
    return "#172126" if luminance > 0.58 else "#FFFFFF"

canvas = Image.new("RGB", (WIDTH, HEIGHT), "#FFF9ED")
draw = ImageDraw.Draw(canvas)

draw.rectangle((0, 0, WIDTH, 18), fill="#C64C31")
draw.text((96, 85), "TUTORIAIS DE IA", font=font(28, True), fill="#006D77")
draw.text((96, 145), "Oficina Solar", font=font(70, True), fill="#172126")
draw.text((98, 240), "Uma direção editorial: papel quente, tinta grafite, barro, petróleo e cítrico.", font=font(31), fill="#425057")
draw.text((98, 285), "A proposta substitui o roxo como assinatura primária e mantém contraste para leitura e ação.", font=font(26), fill="#526168")

card_width, card_height = 500, 240
start_x, start_y, gap_x, gap_y = 96, 390, 55, 58

for index, (name, hex_color, role) in enumerate(colors):
    col, row = index % 3, index // 3
    x = start_x + col * (card_width + gap_x)
    y = start_y + row * (card_height + gap_y)
    draw.rounded_rectangle((x, y, x + card_width, y + card_height), radius=28, fill=hex_color)
    text_color = contrast_text(hex_color)
    draw.text((x + 32, y + 36), name, font=font(34, True), fill=text_color)
    draw.text((x + 32, y + 89), hex_color, font=font(28, True), fill=text_color)
    draw.text((x + 32, y + 155), role, font=font(24), fill=text_color)

footer_y = 1260
draw.line((96, footer_y - 30, WIDTH - 96, footer_y - 30), fill="#CBBFA8", width=2)
draw.text((96, footer_y), "Recomendação estratégica — ainda não aplicada à interface", font=font(22), fill="#526168")
draw.text((WIDTH - 530, footer_y), "WCAG AA/AAA validado em pares críticos", font=font(22, True), fill="#006D77")

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
canvas.save(OUTPUT)
print(OUTPUT)
