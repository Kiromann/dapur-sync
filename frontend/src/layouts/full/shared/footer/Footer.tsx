import { Link } from "react-router";


// type SearchType = {
//     title: string;
//     href: string;
// };

// const searchSugg: SearchType[] = [
//     { title: "Support", href: "https://shadcndashboard.dev/support" },
// ];

export default function Footer() {
    return (
        <div className="flex flex-row items-center justify-between gap-3 text-center">
            <p className="text-sm text-muted-foreground">
                © 2026 by{" "}
                <Link
                    to="https://github.com/Kiromann" target="_blank"
                    className="hover:text-primary text-muted-foreground"
                >
                    Kiroman
                </Link>
            </p>

            {/* <div className="flex gap-4">
                {searchSugg.map((item, index) => (
                    <Link
                        key={index}
                        target="_blank"
                        to={item.href}
                        className="text-sm hover:text-primary text-muted-foreground"
                    >
                        {item.title}
                    </Link>
                ))}
            </div> */}
        </div>
    );
}
