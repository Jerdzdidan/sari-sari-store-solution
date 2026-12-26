const red = '#c23b2e';
const mango = '#f6b73c';
const cream = '#fff3d6';
const green = '#17805f';
const blue = '#2468a8';
const orange = '#e9743a';
const flagColors = [red, mango, blue, cream, green, orange];

const range = (count: number) => Array.from({ length: count }, (_, i) => i);

/** Points on the string of banderitas, which sags between the palm and the post. */
const flags = range(19).map((i) => {
    const t = (i + 0.5) / 19;

    return {
        x: 850 * t,
        y: 175 * (1 - t) ** 2 + 2 * 285 * t * (1 - t) + 165 * t ** 2,
        color: flagColors[i % flagColors.length],
    };
});

/** What stands on a shelf, left to right: shape, color. */
const shelf = [
    ['can', red],
    ['can', red],
    ['bottle', green],
    ['bottle', green],
    ['box', mango],
    ['can', blue],
    ['can', blue],
    ['bottle', orange],
    ['box', cream],
    ['box', cream],
    ['can', green],
    ['bottle', red],
    ['bottle', red],
    ['box', blue],
    ['can', mango],
    ['can', mango],
    ['bottle', blue],
    ['box', orange],
] as const;

/** A sari-sari store at dusk, with the store's own name on the sign. */
export default function StoreScene({
    name,
    className,
}: {
    name: string;
    className?: string;
}) {
    return (
        <svg
            viewBox="0 0 900 1000"
            preserveAspectRatio="xMidYMax slice"
            role="img"
            aria-label={`${name}, a sari-sari store with its lights on at dusk`}
            className={className}
        >
            <defs>
                <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#0f3440" />
                    <stop offset=".32" stopColor="#2b6468" />
                    <stop offset=".56" stopColor="#dd8a55" />
                    <stop offset=".72" stopColor="#f8cd86" />
                </linearGradient>
                <radialGradient id="inside" cx=".5" cy=".2" r=".75">
                    <stop offset="0" stopColor="#fff2c4" />
                    <stop offset="1" stopColor="#eda552" />
                </radialGradient>
                <radialGradient id="glow">
                    <stop offset="0" stopColor="#fff2c4" stopOpacity=".95" />
                    <stop offset="1" stopColor="#fff2c4" stopOpacity="0" />
                </radialGradient>
            </defs>

            <rect width="900" height="1000" fill="url(#sky)" />
            <path
                d="M742 62a46 46 0 1 0 40 72 38 38 0 0 1-40-72z"
                fill={cream}
            />
            <g fill={cream}>
                {[
                    [120, 60],
                    [236, 118],
                    [372, 48],
                    [512, 96],
                    [628, 40],
                    [842, 78],
                ].map(([x, y]) => (
                    <circle key={x} cx={x} cy={y} r="2.5" />
                ))}
            </g>

            {/* The neighbors */}
            <path
                d="M0 520l70-52 82 58v380H0zM690 500l96-70 114 74v400H690z"
                fill="#245258"
            />
            <path
                d="M0 640l46-34 60 40v260H0zM800 620h100v290H800z"
                fill="#1a4349"
            />
            <path
                d="M22 676h22v28H22zM846 660h24v30h-24zM846 712h24v30h-24z"
                fill={mango}
            />

            {/* A coconut palm */}
            <path
                d="M34 910c-10-190 2-400 38-618l14 4C58 510 52 720 60 910z"
                fill="#123a40"
            />
            <g fill="#123a40">
                <path d="M80 292C40 236-10 232-50 262c50-8 90 4 130 30z" />
                <path d="M80 292C58 214 8 176-46 178c56 18 94 56 126 114z" />
                <path d="M80 292c-6-84 22-138 74-160-36 42-52 94-74 160z" />
                <path d="M80 292c34-72 92-98 146-86-58 10-102 40-146 86z" />
                <path d="M80 292c48-40 106-38 146 0-52-16-98-14-146 0z" />
                <path d="M80 292c44-8 84 22 98 72-28-38-58-60-98-72z" />
                <path d="M80 292c-42 4-72 40-80 92 18-44 44-72 80-92z" />
                <circle cx="70" cy="304" r="12" />
                <circle cx="92" cy="308" r="12" />
            </g>

            {/* The electric post and its wires */}
            <path
                d="M846 130h14v790h-14zM806 158h94v9h-94zM818 192h70v8h-70z"
                fill="#123a40"
            />
            <g fill="none" stroke="#123a40" strokeWidth="2.5">
                <path d="M812 158Q420 236 0 96M888 158l20-4M824 192Q420 262 0 130" />
            </g>

            {/* Banderitas */}
            <path
                d="M0 175Q425 285 850 165"
                fill="none"
                stroke={cream}
                strokeWidth="2"
            />
            {flags.map(({ x, y, color }) => (
                <path key={x} d={`M${x - 14} ${y}h28l-14 34z`} fill={color} />
            ))}

            {/* The wall */}
            <path d="M96 330h708v580H96z" fill="#1f7a63" />
            <g stroke="#17624f" strokeWidth="3">
                {range(17).map((i) => (
                    <path key={i} d={`M${136 + i * 40} 330v580`} />
                ))}
            </g>

            {/* The roof, in yero */}
            <path d="M100 268h700l46 74H54z" fill="#a4583c" />
            <g stroke="#85432c" strokeWidth="5">
                {range(20).map((i) => (
                    <path
                        key={i}
                        d={`M${118 + i * 35} 268L${76 + i * 39.4} 342`}
                    />
                ))}
            </g>
            <path d="M54 342h792v9H54z" fill="#6f3622" />

            {/* The painted sign */}
            <path d="M200 262h10v40h-10zM690 262h10v40h-10z" fill="#4a2a1b" />
            <rect
                x="140"
                y="288"
                width="620"
                height="134"
                rx="14"
                fill="#4a2a1b"
                opacity=".45"
            />
            <rect
                x="140"
                y="280"
                width="620"
                height="134"
                rx="14"
                fill={red}
                stroke={mango}
                strokeWidth="8"
            />
            <rect
                x="156"
                y="296"
                width="588"
                height="102"
                rx="6"
                fill="none"
                stroke={cream}
                strokeWidth="2.5"
            />
            <SignText name={name} />

            {/* The window */}
            <rect
                x="150"
                y="500"
                width="600"
                height="262"
                fill="url(#inside)"
                stroke="#5a341f"
                strokeWidth="14"
            />
            {[618, 704].map((y, row) => (
                <g key={y}>
                    {shelf.map(([shape, color], i) => (
                        <Goods
                            key={i}
                            shape={shape}
                            color={
                                shelf[(i + row * 7) % shelf.length][1] ?? color
                            }
                            x={166 + i * 32}
                            y={y}
                        />
                    ))}
                    <path d={`M157 ${y}h586v9H157z`} fill="#9a6234" />
                </g>
            ))}
            <path d="M448 507h4v44h-4z" fill="#3b2415" />
            <circle cx="450" cy="568" r="92" fill="url(#glow)" />
            <circle cx="450" cy="566" r="17" fill="#fffbe8" />

            {/* Sachets, sold tingi from the strip */}
            {[176, 214, 252, 290, 328, 548, 586, 624, 662, 700].map(
                (x, strip) => (
                    <g key={x} fill={flagColors[(strip * 5 + 1) % 6]}>
                        {range(strip % 2 ? 5 : 4).map((i) => (
                            <g key={i}>
                                <rect
                                    x={x - 14}
                                    y={508 + i * 27}
                                    width="28"
                                    height="25"
                                    rx="2"
                                />
                                <rect
                                    x={x - 8}
                                    y={515 + i * 27}
                                    width="16"
                                    height="9"
                                    rx="4.5"
                                    fill="#fff"
                                    opacity=".65"
                                />
                            </g>
                        ))}
                    </g>
                ),
            )}

            {/* The bars, with an opening to pay through */}
            <g stroke="#2c2320" strokeWidth="5" fill="none">
                {range(14).map((i) => {
                    const x = 190 + i * 40;

                    return (
                        <path
                            key={x}
                            d={`M${x} 507V${x > 380 && x < 520 ? 676 : 755}`}
                        />
                    );
                })}
                <path d="M157 590h586M157 676h586M380 676v79M520 676v79" />
            </g>

            {/* The awning */}
            {range(19).map((i) => (
                <path
                    key={i}
                    d={`M${116 + i * 35.2} 428h35.2L${110 + i * 40} 508a20 20 0 0 1-40 0z`}
                    fill={i % 2 ? cream : mango}
                />
            ))}
            <path
                d={`M${70} 496h760v12${'a20 20 0 0 1-40 0'.repeat(19)}z`}
                fill="#4a2a1b"
                opacity=".16"
            />

            {/* The counter */}
            <path d="M122 762h656v22H122z" fill="#a86c3b" />
            <path d="M122 784h656v10H122z" fill="#5a341f" />
            {[172, 236, 300].map((x, jar) => (
                <g key={x}>
                    <rect
                        x={x}
                        y="706"
                        width="50"
                        height="56"
                        rx="9"
                        fill="#e6f4ee"
                        opacity=".8"
                    />
                    {range(9).map((i) => (
                        <circle
                            key={i}
                            cx={x + 11 + (i % 3) * 14}
                            cy={753 - Math.floor(i / 3) * 13}
                            r="6.5"
                            fill={flagColors[(i * (jar + 1) + jar) % 6]}
                        />
                    ))}
                    <rect
                        x={x + 3}
                        y="696"
                        width="44"
                        height="12"
                        rx="3"
                        fill={[red, green, blue][jar]}
                    />
                </g>
            ))}
            {/* Itlog */}
            <g fill="#f3d9b8">
                {range(5).map((i) => (
                    <ellipse
                        key={i}
                        cx={562 + i * 22}
                        cy="744"
                        rx="10"
                        ry="13"
                    />
                ))}
            </g>
            <path d="M546 747h120l-8 15H554z" fill="#7d8c86" />
            {/* The store cat */}
            <g fill="#33272a">
                <path d="M700 762c-6-34 4-58 24-60 22 0 34 24 32 60z" />
                <path d="M704 712l-5-32 15 11h16l14-11-3 32c-3 12-34 13-37 0z" />
                <path
                    d="M754 758c26 4 30 26 18 48"
                    fill="none"
                    stroke="#33272a"
                    strokeWidth="9"
                    strokeLinecap="round"
                />
                <circle cx="715" cy="704" r="2.5" fill={mango} />
                <circle cx="730" cy="704" r="2.5" fill={mango} />
            </g>

            {/* Two hand-painted cards */}
            <g transform="rotate(-2 440 846)">
                <rect
                    x="318"
                    y="810"
                    width="236"
                    height="76"
                    rx="3"
                    fill={cream}
                />
                <text
                    x="436"
                    y="842"
                    textAnchor="middle"
                    fill={red}
                    className="font-sign"
                    fontSize="22"
                >
                    Bawal ang utang
                </text>
                <text
                    x="436"
                    y="870"
                    textAnchor="middle"
                    fill="#1b2420"
                    className="font-sign"
                    fontSize="18"
                >
                    ngayon, bukas na lang
                </text>
            </g>
            <g transform="rotate(3 610 840)">
                <rect
                    x="576"
                    y="812"
                    width="82"
                    height="62"
                    rx="3"
                    fill={blue}
                />
                <text
                    x="617"
                    y="839"
                    textAnchor="middle"
                    fill="#fff"
                    className="font-sign"
                    fontSize="20"
                >
                    May
                </text>
                <text
                    x="617"
                    y="862"
                    textAnchor="middle"
                    fill="#fff"
                    className="font-sign"
                    fontSize="22"
                >
                    yelo
                </text>
            </g>

            {/* The street, lit from the window */}
            <path d="M0 910h900v90H0z" fill="#4b4a46" />
            <path d="M0 910h900v8H0z" fill="#6b675f" />
            <ellipse
                cx="450"
                cy="958"
                rx="330"
                ry="34"
                fill="url(#glow)"
                opacity=".5"
            />

            {/* A bench for whoever stays to talk */}
            <path
                d="M118 868h180v14H118zM134 882h12v72h-12zM270 882h12v72h-12zM140 914h136v8H140z"
                fill="#8a5630"
            />
            <path d="M118 868h180v5H118z" fill="#b8793f" />
            {/* Tsinelas */}
            <g transform="rotate(-8 346 958)">
                {[328, 356].map((x) => (
                    <g key={x}>
                        <ellipse cx={x} cy="956" rx="10" ry="19" fill={blue} />
                        <path
                            d={`M${x - 8} 958l8-10 8 10`}
                            fill="none"
                            stroke={cream}
                            strokeWidth="3.5"
                        />
                    </g>
                ))}
            </g>

            {/* Crates of softdrinks */}
            {[
                [686, 884, red],
                [694, 820, mango],
            ].map(([x, y, color]) => (
                <g key={y}>
                    {range(5).map((i) => (
                        <path
                            key={i}
                            d={`M${Number(x) + 10 + i * 20} ${Number(y) + 6}v-14h3v-8h8v8h3v14z`}
                            fill="#3f7f5d"
                        />
                    ))}
                    <rect
                        x={x}
                        y={y}
                        width="112"
                        height="62"
                        rx="4"
                        fill={String(color)}
                    />
                    <path
                        d={`M${Number(x) + 8} ${Number(y) + 32}h96v8h-96zM${Number(x) + 38} ${Number(y) + 12}h36v10h-36z`}
                        fill="#1b2420"
                        opacity=".35"
                    />
                </g>
            ))}

            {/* A plant in an old biscuit can */}
            <g fill="#2f8f5b">
                <path d="M60 908c-34-20-46-60-36-92 24 22 36 54 36 92z" />
                <path d="M60 908c-8-44 4-92 28-118 12 44 2 86-28 118z" />
                <path d="M60 908c10-34 38-58 70-60-8 32-34 54-70 60z" />
            </g>
            <path d="M34 900h54l-4 58H38z" fill={orange} />
            <path d="M34 900h54v9H34z" fill="#a4442a" />
        </svg>
    );
}

function SignText({ name }: { name: string }) {
    const text = {
        x: 450,
        textAnchor: 'middle' as const,
        className: 'font-sign',
        // Long store names get smaller letters, so they stay on the board.
        fontSize: Math.min(82, 940 / name.length),
        dominantBaseline: 'central' as const,
    };

    return (
        <>
            <text {...text} x={454} y={352} fill="#6b1b13">
                {name}
            </text>
            <text {...text} y={347} fill="#ffe2a3">
                {name}
            </text>
        </>
    );
}

function Goods({
    shape,
    color,
    x,
    y,
}: {
    shape: 'can' | 'bottle' | 'box';
    color: string;
    x: number;
    y: number;
}) {
    if (shape === 'can') {
        return (
            <g>
                <rect
                    x={x}
                    y={y - 36}
                    width="25"
                    height="36"
                    rx="3"
                    fill={color}
                />
                <path
                    d={`M${x} ${y - 25}h25v13h-25z`}
                    fill="#fff"
                    opacity=".7"
                />
            </g>
        );
    }

    if (shape === 'bottle') {
        return (
            <g>
                <path
                    d={`M${x + 8} ${y - 50}h8v12c6 4 7 8 7 14v24H${x + 1}v-24c0-6 1-10 7-14z`}
                    fill={color}
                />
                <path
                    d={`M${x + 1} ${y - 20}h22v11h-22z`}
                    fill="#fff"
                    opacity=".7"
                />
            </g>
        );
    }

    return (
        <g>
            <rect x={x} y={y - 44} width="28" height="44" fill={color} />
            <circle
                cx={x + 14}
                cy={y - 24}
                r="7"
                fill="#1b2420"
                opacity=".25"
            />
        </g>
    );
}
