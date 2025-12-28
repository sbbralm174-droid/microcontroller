import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";


export const metadata = {
  title: 'andon microcontroller project',
  description: 'andon, A creative fusion of traditional sewing/embroidery with embedded electronics, using a microcontroller to add interactivity to fabric-based projects. The system responds to touch, light, sound, or motion to control LEDs, sound, or haptic feedback, making the textile “alive.”',
  other: {
    'google-site-verification': 'Be9Wzc0GMQ1lthYIMSiN3yF_-MuAQNerN85TCG-ESNI',
  },
}

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});



export default function RootLayout({ children }) {
  return (
    <html lang="en" >
      <body 
        className={`${geistSans.variable} ${geistMono.variable} antialiased` }
      
      >
          {children}
          
      </body>
    </html>
  );
}
